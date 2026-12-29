import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex, toObjectId } from "../utils/helpers.js";
import { publicPackageFilter } from "../utils/queries.js";
import { validateCategory } from "../validators/category.validator.js";

// GET /api/categories  (public)
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await col("categories").find().sort({ name: 1 }).toArray();
  const counts = await col("packages")
    .aggregate([{ $match: publicPackageFilter }, { $group: { _id: "$categoryId", count: { $sum: 1 } } }])
    .toArray();
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(categories.map((c) => ({ ...c, packageCount: countMap.get(String(c._id)) || 0 })));
});

// POST /api/categories  (admin)
export const createCategory = asyncHandler(async (req, res) => {
  const data = validateCategory(req.body);
  const exists = await col("categories").findOne({
    name: { $regex: `^${escapeRegex(data.name)}$`, $options: "i" },
  });
  if (exists) throw new ApiError(409, "A category with this name already exists.");

  const doc = { ...data, createdAt: new Date(), updatedAt: new Date() };
  const result = await col("categories").insertOne(doc);
  res.status(201).json({ message: "Category created.", category: { ...doc, _id: result.insertedId } });
});

// PUT /api/categories/:id  (admin)
export const updateCategory = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "category id");
  const data = validateCategory(req.body);

  const duplicate = await col("categories").findOne({
    _id: { $ne: _id },
    name: { $regex: `^${escapeRegex(data.name)}$`, $options: "i" },
  });
  if (duplicate) throw new ApiError(409, "A category with this name already exists.");

  const updated = await col("categories").findOneAndUpdate(
    { _id },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!updated) throw new ApiError(404, "Category not found.");

  // Keep the category name on packages in sync.
  await col("packages").updateMany({ categoryId: _id }, { $set: { category: data.name } });
  res.json({ message: "Category updated.", category: updated });
});

// DELETE /api/categories/:id  (admin)
export const deleteCategory = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "category id");
  const inUse = await col("packages").countDocuments({ categoryId: _id, isDeleted: { $ne: true } });
  if (inUse > 0) {
    throw new ApiError(400, `This category is used by ${inUse} package(s). Move or remove them first.`);
  }
  const result = await col("categories").deleteOne({ _id });
  if (!result.deletedCount) throw new ApiError(404, "Category not found.");
  res.json({ message: "Category deleted." });
});
