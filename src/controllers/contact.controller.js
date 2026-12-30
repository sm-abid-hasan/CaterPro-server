// import { col } from "../config/db.js";
// import asyncHandler from "../utils/asyncHandler.js";
// import ApiError from "../utils/ApiError.js";
// import { isEmail, str } from "../utils/helpers.js";

// // POST /api/contact  (public)
// export const sendMessage = asyncHandler(async (req, res) => {
//   const name = str(req.body.name, 80);
//   const email = str(req.body.email, 120);
//   const subject = str(req.body.subject, 120);
//   const message = str(req.body.message, 2000);

//   if (name.length < 2) throw new ApiError(400, "Please enter your name.");
//   if (!isEmail(email)) throw new ApiError(400, "Please enter a valid email address.");
//   if (message.length < 10) throw new ApiError(400, "Your message must be at least 10 characters.");

//   await col("contactMessages").insertOne({ name, email, subject, message, createdAt: new Date() });
//   res.status(201).json({ message: "Thanks! We received your message and will reply soon." });
// });

import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  escapeRegex,
  getPagination,
  isEmail,
  paginated,
  str,
  toObjectId,
} from "../utils/helpers.js";

// POST /api/contact  (public)
export const sendMessage = asyncHandler(async (req, res) => {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120);
  const subject = str(req.body.subject, 120);
  const message = str(req.body.message, 2000);

  if (name.length < 2) throw new ApiError(400, "Please enter your name.");
  if (!isEmail(email))
    throw new ApiError(400, "Please enter a valid email address.");
  if (message.length < 10)
    throw new ApiError(400, "Your message must be at least 10 characters.");

  await col("contactMessages").insertOne({
    name,
    email,
    subject,
    message,
    read: false,
    createdAt: new Date(),
  });
  res
    .status(201)
    .json({ message: "Thanks! We received your message and will reply soon." });
});

// GET /api/admin/messages?status=unread&search=&page=  (admin)
export const listMessages = asyncHandler(async (req, res) => {
  const status = str(req.query.status, 10);
  const search = str(req.query.search, 80);

  const filter = {};
  if (status === "unread") filter.read = { $ne: true };
  if (status === "read") filter.read = true;
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [
      { name: regex },
      { email: regex },
      { subject: regex },
      { message: regex },
    ];
  }

  const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const [data, total, unread] = await Promise.all([
    col("contactMessages")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("contactMessages").countDocuments(filter),
    col("contactMessages").countDocuments({ read: { $ne: true } }),
  ]);
  res.json({ ...paginated(data, total, pageInfo), unread });
});

// PATCH /api/admin/messages/:id/read  body: { read: true | false }  (admin)
export const setMessageRead = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "message id");
  const result = await col("contactMessages").updateOne(
    { _id },
    { $set: { read: req.body.read !== false } },
  );
  if (!result.matchedCount) throw new ApiError(404, "Message not found.");
  res.json({ message: "Message updated." });
});

// DELETE /api/admin/messages/:id  (admin)
export const deleteMessage = asyncHandler(async (req, res) => {
  const result = await col("contactMessages").deleteOne({
    _id: toObjectId(req.params.id, "message id"),
  });
  if (!result.deletedCount) throw new ApiError(404, "Message not found.");
  res.json({ message: "Message deleted." });
});