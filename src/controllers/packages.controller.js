import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex, getPagination, paginated, str, toObjectId } from "../utils/helpers.js";
import { publicPackageFilter } from "../utils/queries.js";
import { validatePackageInput } from "../validators/package.validator.js";

const SORTS = {
  price_asc: { pricePerPerson: 1, _id: 1 },
  price_desc: { pricePerPerson: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

// Cards do not need the full menu.
const LIST_PROJECTION = { menuItems: 0, gallery: 0, additionalInfo: 0, description: 0 };

// GET /api/packages  (public) - search, filter, sort and paginate in the database
export const getPackages = asyncHandler(async (req, res) => {
  const search = str(req.query.search, 100);
  const category = str(req.query.category, 80);
  const minPrice = str(req.query.minPrice, 12);
  const maxPrice = str(req.query.maxPrice, 12);
  const sort = str(req.query.sort, 20);

  const filter = { ...publicPackageFilter };
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
  if (category) filter.category = category;

  const price = {};
  if (minPrice !== "" && !Number.isNaN(Number(minPrice))) price.$gte = Number(minPrice);
  if (maxPrice !== "" && !Number.isNaN(Number(maxPrice))) price.$lte = Number(maxPrice);
  if (Object.keys(price).length) filter.pricePerPerson = price;

  const pageInfo = getPagination(req.query, { defaultLimit: 9, maxLimit: 30 });
  const [data, total] = await Promise.all([
    col("packages")
      .find(filter, { projection: LIST_PROJECTION })
      .sort(SORTS[sort] || SORTS.newest)
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("packages").countDocuments(filter),
  ]);

  res.json(paginated(data, total, pageInfo));
});

// GET /api/packages/featured  (public)
export const getFeaturedPackages = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 6, 12);
  const data = await col("packages")
    .find(publicPackageFilter, { projection: LIST_PROJECTION })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  res.json(data);
});

// GET /api/packages/:id  (public)
export const getPackageById = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "package id");
  const pkg = await col("packages").findOne({ _id, ...publicPackageFilter });
  if (!pkg) throw new ApiError(404, "This package was not found or is not available.");

  const [business, reviews, ratingAgg] = await Promise.all([
    col("businessProfiles").findOne({ userId: pkg.managerId }),
    col("reviews").find({ packageId: _id }).sort({ createdAt: -1 }).limit(10).toArray(),
    col("reviews")
      .aggregate([{ $match: { packageId: _id } }, { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } }])
      .toArray(),
  ]);

  res.json({
    ...pkg,
    business: {
      businessName: business?.businessName || pkg.businessName || pkg.managerName,
      description: business?.description || "",
      phone: business?.phone || "",
      address: business?.address || "",
      image: business?.image || "",
    },
    reviews,
    rating: { average: ratingAgg[0] ? Number(ratingAgg[0].avg.toFixed(1)) : 0, count: ratingAgg[0]?.count || 0 },
  });
});

// Loads a package and makes sure the current user may change it.
async function getEditablePackage(req) {
  const _id = toObjectId(req.params.id, "package id");
  const pkg = await col("packages").findOne({ _id, isDeleted: { $ne: true } });
  if (!pkg) throw new ApiError(404, "Package not found.");
  if (req.user.role !== "admin" && pkg.managerId !== req.user.id) {
    throw new ApiError(403, "You can only manage your own packages.");
  }
  return pkg;
}

// GET /api/packages/manage/:id  (manager owner / admin) - for the edit form
export const getPackageForEdit = asyncHandler(async (req, res) => {
  res.json(await getEditablePackage(req));
});

// GET /api/packages/mine  (manager)
export const getMyPackages = asyncHandler(async (req, res) => {
  const filter = { managerId: req.user.id, isDeleted: { $ne: true } };
  const search = str(req.query.search, 100);
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };

  const packages = await col("packages").find(filter).sort({ createdAt: -1 }).toArray();
  const counts = await col("bookings")
    .aggregate([{ $match: { managerId: req.user.id } }, { $group: { _id: "$packageId", count: { $sum: 1 } } }])
    .toArray();
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(packages.map((p) => ({ ...p, bookingCount: countMap.get(String(p._id)) || 0 })));
});

// POST /api/packages  (manager)
export const createPackage = asyncHandler(async (req, res) => {
  const data = await validatePackageInput(req.body);
  const business = await col("businessProfiles").findOne({ userId: req.user.id });

  const doc = {
    ...data,
    managerId: req.user.id,
    managerName: req.user.name,
    businessName: business?.businessName || req.user.name,
    visibility: "visible",
    managerActive: true,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await col("packages").insertOne(doc);
  res.status(201).json({ message: "Package created.", package: { ...doc, _id: result.insertedId } });
});

// PUT /api/packages/:id  (manager owner / admin)
export const updatePackage = asyncHandler(async (req, res) => {
  const pkg = await getEditablePackage(req);
  const data = await validatePackageInput(req.body);
  await col("packages").updateOne({ _id: pkg._id }, { $set: { ...data, updatedAt: new Date() } });
  res.json({ message: "Package updated." });
});

// DELETE /api/packages/:id  (manager owner / admin)
export const deletePackage = asyncHandler(async (req, res) => {
  const pkg = await getEditablePackage(req);
  const bookingCount = await col("bookings").countDocuments({ packageId: pkg._id });

  if (bookingCount > 0) {
    // Soft delete: booking history keeps working because bookings store a snapshot.
    await col("packages").updateOne(
      { _id: pkg._id },
      { $set: { isDeleted: true, isAvailable: false, updatedAt: new Date() } }
    );
    return res.json({ message: "Package removed. Existing booking records were kept safe." });
  }
  await col("packages").deleteOne({ _id: pkg._id });
  res.json({ message: "Package deleted." });
});

// PATCH /api/packages/:id/visibility  (admin)
export const setVisibility = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "package id");
  const visibility = str(req.body.visibility, 10);
  if (!["visible", "hidden"].includes(visibility)) throw new ApiError(400, "Visibility must be visible or hidden.");
  const result = await col("packages").updateOne({ _id, isDeleted: { $ne: true } }, { $set: { visibility } });
  if (!result.matchedCount) throw new ApiError(404, "Package not found.");
  res.json({ message: `Package is now ${visibility}.` });
});

// GET /api/packages/admin/all  (admin)
export const getAllPackagesAdmin = asyncHandler(async (req, res) => {
  const filter = { isDeleted: { $ne: true } };
  const search = str(req.query.search, 100);
  const category = str(req.query.category, 80);
  const visibility = str(req.query.visibility, 10);
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ name: regex }, { managerName: regex }, { businessName: regex }];
  }
  if (category) filter.category = category;
  if (["visible", "hidden"].includes(visibility)) filter.visibility = visibility;

  const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const [data, total] = await Promise.all([
    col("packages").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
    col("packages").countDocuments(filter),
  ]);
  res.json(paginated(data, total, pageInfo));
});
