import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex, getPagination, isEmail, paginated, str, userIdFilter } from "../utils/helpers.js";
import { notifyUser } from "../utils/notify.js";
import { findUserById } from "../utils/users.js";

const ROLES = ["customer", "manager", "admin"];

// Never send password hashes or tokens to the browser.
const publicUser = (u) => ({
  id: u._id.toString(),
  name: u.name,
  email: u.email,
  image: u.image || "",
  phone: u.phone || "",
  address: u.address || "",
  role: u.role || "customer",
  isActive: u.isActive !== false,
  createdAt: u.createdAt,
});

async function giveBusinessProfile(user, businessName) {
  const userId = user._id.toString();
  await col("businessProfiles").updateOne(
    { userId },
    {
      $setOnInsert: {
        businessName: businessName || `${user.name}'s Catering`,
        description: "",
        phone: user.phone || "",
        address: "",
        image: "",
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );
}

// Packages of inactive/demoted managers are hidden from customers.
const syncPackages = (userId, active) =>
  col("packages").updateMany({ managerId: userId }, { $set: { managerActive: active } });

async function endSessions(user) {
  const ids = [user._id.toString(), user._id];
  await col("session").deleteMany({ userId: { $in: ids } });
}

// ------------------------------------------------------------ managers

// GET /api/admin/managers
export const getManagers = asyncHandler(async (req, res) => {
  const filter = { role: "manager" };
  const search = str(req.query.search, 80);
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }];
  }
  const users = await col("user").find(filter).sort({ createdAt: -1 }).toArray();
  const ids = users.map((u) => u._id.toString());

  const [profiles, packageCounts, bookingCounts] = await Promise.all([
    col("businessProfiles").find({ userId: { $in: ids } }).toArray(),
    col("packages").aggregate([{ $match: { managerId: { $in: ids }, isDeleted: { $ne: true } } }, { $group: { _id: "$managerId", count: { $sum: 1 } } }]).toArray(),
    col("bookings").aggregate([{ $match: { managerId: { $in: ids } } }, { $group: { _id: "$managerId", count: { $sum: 1 } } }]).toArray(),
  ]);
  const profileMap = new Map(profiles.map((p) => [p.userId, p]));
  const pMap = new Map(packageCounts.map((c) => [c._id, c.count]));
  const bMap = new Map(bookingCounts.map((c) => [c._id, c.count]));

  res.json(
    users.map((u) => ({
      ...publicUser(u),
      businessName: profileMap.get(u._id.toString())?.businessName || "",
      packageCount: pMap.get(u._id.toString()) || 0,
      bookingCount: bMap.get(u._id.toString()) || 0,
    }))
  );
});

// POST /api/admin/managers  body: { email, businessName }  -> authorizes a registered user as manager
export const addManager = asyncHandler(async (req, res) => {
  const email = str(req.body.email, 120).toLowerCase();
  if (!isEmail(email)) throw new ApiError(400, "Please enter a valid email address.");
  const user = await col("user").findOne({ email });
  if (!user) throw new ApiError(404, "No registered user has this email. Ask them to register first.");
  if (user.role === "admin") throw new ApiError(400, "This user is an admin.");
  if (user.role === "manager") throw new ApiError(400, "This user is already a catering manager.");

  await col("user").updateOne({ _id: user._id }, { $set: { role: "manager", isActive: true, updatedAt: new Date() } });
  await giveBusinessProfile(user, str(req.body.businessName, 100));
  await syncPackages(user._id.toString(), true);
  await notifyUser(user._id, {
    title: "You are now a Catering Manager",
    message: "The admin approved your account. Open your manager dashboard to create packages.",
    link: "/dashboard/manager",
  });
  res.status(201).json({ message: `${user.name} is now a catering manager.` });
});

// GET /api/admin/managers/:id
export const getManagerDetails = asyncHandler(async (req, res) => {
  const user = await findUserById(req.params.id);
  if (!user || user.role !== "manager") throw new ApiError(404, "Catering manager not found.");
  const id = user._id.toString();
  const [profile, packages, bookings, revenue] = await Promise.all([
    col("businessProfiles").findOne({ userId: id }),
    col("packages").find({ managerId: id, isDeleted: { $ne: true } }).sort({ createdAt: -1 }).toArray(),
    col("bookings").find({ managerId: id }).sort({ createdAt: -1 }).limit(20).toArray(),
    col("bookings").aggregate([{ $match: { managerId: id, paymentStatus: "Paid" } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]).toArray(),
  ]);
  res.json({
    manager: publicUser(user),
    business: profile,
    packages,
    bookings,
    totalBookings: await col("bookings").countDocuments({ managerId: id }),
    revenue: revenue[0]?.total || 0,
  });
});

// PATCH /api/admin/managers/:id/status  body: { isActive }
export const setManagerStatus = asyncHandler(async (req, res) => {
  const user = await findUserById(req.params.id);
  if (!user || user.role !== "manager") throw new ApiError(404, "Catering manager not found.");
  const isActive = req.body.isActive === true;
  await col("user").updateOne({ _id: user._id }, { $set: { isActive, updatedAt: new Date() } });
  await syncPackages(user._id.toString(), isActive);
  if (!isActive) await endSessions(user);
  res.json({ message: isActive ? "Manager activated." : "Manager deactivated." });
});

// ------------------------------------------------------------ customers / users

// GET /api/admin/users?search=&role=customer&page=
export const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  const role = str(req.query.role, 10);
  if (role === "customer") filter.$and = [{ $or: [{ role: "customer" }, { role: { $exists: false } }] }];
  else if (ROLES.includes(role)) filter.role = role;

  const search = str(req.query.search, 80);
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$and = [...(filter.$and || []), { $or: [{ name: regex }, { email: regex }] }];
  }
  const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const [users, total] = await Promise.all([
    col("user").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
    col("user").countDocuments(filter),
  ]);
  res.json(paginated(users.map(publicUser), total, pageInfo));
});

// GET /api/admin/users/:id
export const getUserDetails = asyncHandler(async (req, res) => {
  const user = await findUserById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");
  const id = user._id.toString();
  const [bookingCount, spent] = await Promise.all([
    col("bookings").countDocuments({ customerId: id }),
    col("bookings").aggregate([{ $match: { customerId: id, paymentStatus: "Paid" } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }]).toArray(),
  ]);
  res.json({ user: publicUser(user), bookingCount, totalPaid: spent[0]?.total || 0 });
});

// PATCH /api/admin/users/:id/role  body: { role }
export const changeUserRole = asyncHandler(async (req, res) => {
  const role = str(req.body.role, 10);
  if (!ROLES.includes(role)) throw new ApiError(400, "Role must be customer, manager or admin.");
  const user = await findUserById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");
  if (user._id.toString() === req.user.id) throw new ApiError(400, "You cannot change your own role.");

  await col("user").updateOne(userIdFilter(req.params.id), { $set: { role, isActive: true, updatedAt: new Date() } });
  if (role === "manager") {
    await giveBusinessProfile(user);
    await syncPackages(user._id.toString(), true);
  } else {
    await syncPackages(user._id.toString(), false);
  }
  await notifyUser(user._id, {
    title: "Your role was updated",
    message: `Your account role is now "${role}". Please log in again if the menu looks different.`,
    link: "/dashboard",
  });
  res.json({ message: `${user.name} is now a ${role}.` });
});

// ------------------------------------------------------------ business profile (manager)

// GET /api/profile/business
export const getBusinessProfile = asyncHandler(async (req, res) => {
  const profile = await col("businessProfiles").findOne({ userId: req.user.id });
  res.json(profile || { userId: req.user.id, businessName: "", description: "", phone: "", address: "", image: "" });
});

// PUT /api/profile/business
export const updateBusinessProfile = asyncHandler(async (req, res) => {
  const businessName = str(req.body.businessName, 100);
  const description = str(req.body.description, 1000);
  const phone = str(req.body.phone, 25);
  const address = str(req.body.address, 200);
  const image = str(req.body.image, 1000);

  if (businessName.length < 2) throw new ApiError(400, "Business name is required.");
  if (phone && !/^[+\d][\d\s-]{6,19}$/.test(phone)) throw new ApiError(400, "Please enter a valid phone number.");
  if (image && !/^https?:\/\//i.test(image)) throw new ApiError(400, "Business image must be a valid URL.");

  await col("businessProfiles").updateOne(
    { userId: req.user.id },
    { $set: { businessName, description, phone, address, image, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );
  // Keep the denormalized business name on packages up to date.
  await col("packages").updateMany({ managerId: req.user.id }, { $set: { businessName } });
  res.json({ message: "Business profile updated." });
});
