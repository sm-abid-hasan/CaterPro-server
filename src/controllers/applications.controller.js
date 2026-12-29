import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex, getPagination, paginated, str, toObjectId, userIdFilter } from "../utils/helpers.js";
import { notifyUser } from "../utils/notify.js";
import { findUserById } from "../utils/users.js";

const PHONE = /^[+\d][\d\s-]{6,19}$/;

// ------------------------------------------------------------ customer side

// POST /api/manager-applications  (customer) - ask the admin to become a Catering Manager
export const applyAsManager = asyncHandler(async (req, res) => {
  const businessName = str(req.body.businessName, 100);
  const description = str(req.body.description, 1000);
  const phone = str(req.body.phone, 25);
  const address = str(req.body.address, 200);

  const errors = [];
  if (businessName.length < 2) errors.push("Please enter your business name.");
  if (!PHONE.test(phone)) errors.push("Please enter a valid business phone number.");
  if (address.length < 5) errors.push("Please enter your business address.");
  if (errors.length) throw new ApiError(400, errors[0], errors);

  const existing = await col("managerApplications").findOne({ userId: req.user.id });
  if (existing?.status === "pending") throw new ApiError(409, "You already have an application waiting for approval.");

  const now = new Date();
  const doc = {
    userId: req.user.id,
    name: req.user.name,
    email: req.user.email,
    businessName,
    description,
    phone,
    address,
    status: "pending",
    adminNote: "",
    createdAt: now,
    updatedAt: now,
    reviewedAt: null,
  };
  if (existing) await col("managerApplications").updateOne({ _id: existing._id }, { $set: doc });
  else await col("managerApplications").insertOne(doc);

  // Tell every admin.
  const admins = await col("user").find({ role: "admin" }).project({ _id: 1 }).toArray();
  await Promise.all(
    admins.map((a) =>
      notifyUser(a._id, {
        title: "New catering partner application",
        message: `${req.user.name} applied to become a catering manager (${businessName}).`,
        link: "/dashboard/admin/applications",
      })
    )
  );

  res.status(201).json({ message: "Application sent. The admin will review it soon." });
});

// GET /api/manager-applications/mine  (customer)
export const getMyApplication = asyncHandler(async (req, res) => {
  const application = await col("managerApplications").findOne({ userId: req.user.id });
  res.json(application || null);
});

// ------------------------------------------------------------ admin side

// GET /api/admin/applications?status=pending&search=
export const listApplications = asyncHandler(async (req, res) => {
  const status = str(req.query.status, 10);
  const search = str(req.query.search, 80);

  const filter = {};
  if (["pending", "approved", "rejected"].includes(status)) filter.status = status;
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }, { businessName: regex }];
  }

  const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const [data, total, countRows] = await Promise.all([
    col("managerApplications").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
    col("managerApplications").countDocuments(filter),
    col("managerApplications").aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
  ]);

  const counts = { pending: 0, approved: 0, rejected: 0 };
  countRows.forEach((c) => {
    if (counts[c._id] !== undefined) counts[c._id] = c.count;
  });
  res.json({ ...paginated(data, total, pageInfo), counts });
});

// PATCH /api/admin/applications/:id/approve
export const approveApplication = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "application id");
  const application = await col("managerApplications").findOne({ _id });
  if (!application) throw new ApiError(404, "Application not found.");
  if (application.status !== "pending") throw new ApiError(400, "This application was already reviewed.");

  const user = await findUserById(application.userId);
  if (!user) throw new ApiError(404, "The applicant's account no longer exists.");
  if (user.role === "admin") throw new ApiError(400, "This user is an admin.");

  // 1) give the manager role   2) create the business profile   3) show their packages again
  await col("user").updateOne(userIdFilter(application.userId), { $set: { role: "manager", isActive: true, updatedAt: new Date() } });
  await col("businessProfiles").updateOne(
    { userId: application.userId },
    {
      $set: {
        businessName: application.businessName,
        description: application.description,
        phone: application.phone,
        address: application.address,
        updatedAt: new Date(),
      },
      $setOnInsert: { image: "", createdAt: new Date() },
    },
    { upsert: true }
  );
  await col("packages").updateMany({ managerId: application.userId }, { $set: { managerActive: true } });

  await col("managerApplications").updateOne(
    { _id },
    { $set: { status: "approved", reviewedAt: new Date(), reviewedBy: req.user.id, updatedAt: new Date() } }
  );

  await notifyUser(application.userId, {
    title: "Your partner application was approved",
    message: "Congratulations! You are now a Catering Manager. Please log out and log in again to open your manager dashboard.",
    link: "/dashboard",
  });
  res.json({ message: `${application.name} is now a catering manager.` });
});

// PATCH /api/admin/applications/:id/reject  body: { note }
export const rejectApplication = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "application id");
  const note = str(req.body.note, 300);

  const updated = await col("managerApplications").findOneAndUpdate(
    { _id, status: "pending" },
    { $set: { status: "rejected", adminNote: note, reviewedAt: new Date(), reviewedBy: req.user.id, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!updated) throw new ApiError(400, "This application was already reviewed or does not exist.");

  await notifyUser(updated.userId, {
    title: "Your partner application was not approved",
    message: note ? `Reason: ${note}. You can update your details and apply again.` : "You can update your details and apply again.",
    link: "/dashboard/customer/become-partner",
  });
  res.json({ message: "Application rejected." });
});
