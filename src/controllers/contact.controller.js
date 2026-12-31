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

//THis is the correct form

// import { col } from "../config/db.js";
// import asyncHandler from "../utils/asyncHandler.js";
// import ApiError from "../utils/ApiError.js";
// import {
//   escapeRegex,
//   getPagination,
//   isEmail,
//   paginated,
//   str,
//   toObjectId,
// } from "../utils/helpers.js";

// // POST /api/contact  (public)
// export const sendMessage = asyncHandler(async (req, res) => {
//   const name = str(req.body.name, 80);
//   const email = str(req.body.email, 120);
//   const subject = str(req.body.subject, 120);
//   const message = str(req.body.message, 2000);

//   if (name.length < 2) throw new ApiError(400, "Please enter your name.");
//   if (!isEmail(email))
//     throw new ApiError(400, "Please enter a valid email address.");
//   if (message.length < 10)
//     throw new ApiError(400, "Your message must be at least 10 characters.");

//   await col("contactMessages").insertOne({
//     name,
//     email,
//     subject,
//     message,
//     read: false,
//     createdAt: new Date(),
//   });
//   res
//     .status(201)
//     .json({ message: "Thanks! We received your message and will reply soon." });
// });

// // GET /api/admin/messages?status=unread&search=&page=  (admin)
// export const listMessages = asyncHandler(async (req, res) => {
//   const status = str(req.query.status, 10);
//   const search = str(req.query.search, 80);

//   const filter = {};
//   if (status === "unread") filter.read = { $ne: true };
//   if (status === "read") filter.read = true;
//   if (search) {
//     const regex = { $regex: escapeRegex(search), $options: "i" };
//     filter.$or = [
//       { name: regex },
//       { email: regex },
//       { subject: regex },
//       { message: regex },
//     ];
//   }

//   const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });
//   const [data, total, unread] = await Promise.all([
//     col("contactMessages")
//       .find(filter)
//       .sort({ createdAt: -1 })
//       .skip(pageInfo.skip)
//       .limit(pageInfo.limit)
//       .toArray(),
//     col("contactMessages").countDocuments(filter),
//     col("contactMessages").countDocuments({ read: { $ne: true } }),
//   ]);
//   res.json({ ...paginated(data, total, pageInfo), unread });
// });

// // PATCH /api/admin/messages/:id/read  body: { read: true | false }  (admin)
// export const setMessageRead = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "message id");
//   const result = await col("contactMessages").updateOne(
//     { _id },
//     { $set: { read: req.body.read !== false } },
//   );
//   if (!result.matchedCount) throw new ApiError(404, "Message not found.");
//   res.json({ message: "Message updated." });
// });

// // DELETE /api/admin/messages/:id  (admin)
// export const deleteMessage = asyncHandler(async (req, res) => {
//   const result = await col("contactMessages").deleteOne({
//     _id: toObjectId(req.params.id, "message id"),
//   });
//   if (!result.deletedCount) throw new ApiError(404, "Message not found.");
//   res.json({ message: "Message deleted." });
// });

//experiment one
import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { notifyUser } from "../utils/notify.js";
import {
  escapeRegex,
  getPagination,
  isEmail,
  paginated,
  str,
  toObjectId,
} from "../utils/helpers.js";

// POST /api/contact  (public, optional auth attaches userId/userEmail)
export const sendMessage = asyncHandler(async (req, res) => {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const subject = str(req.body.subject, 120);
  const message = str(req.body.message, 2000);

  if (name.length < 2) throw new ApiError(400, "Please enter your name.");
  if (!isEmail(email))
    throw new ApiError(400, "Please enter a valid email address.");
  if (message.length < 10)
    throw new ApiError(400, "Your message must be at least 10 characters.");

  const doc = {
    name,
    email,
    userId: req.user?.id ? String(req.user.id) : null,
    userEmail: req.user?.email ? String(req.user.email).toLowerCase() : null,
    subject,
    message,
    read: false,
    replies: [],
    repliedAt: null,
    createdAt: new Date(),
  };

  const result = await col("contactMessages").insertOne(doc);
  res.status(201).json({
    message: "Thanks! We received your message and will reply soon.",
    item: { ...doc, _id: result.insertedId },
  });
});

// GET /api/messages/my  (authenticated customer/user)
export const getMyMessages = asyncHandler(async (req, res) => {
  const userId = req.user?.id ? String(req.user.id) : null;
  const userEmail = req.user?.email
    ? String(req.user.email).toLowerCase()
    : null;

  const orConditions = [];
  if (userId) orConditions.push({ userId });
  if (userEmail) orConditions.push({ email: userEmail }, { userEmail });

  if (!orConditions.length) {
    return res.json(paginated([], 0, getPagination(req.query)));
  }

  const filter = { $or: orConditions };
  const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 50 });

  const [data, total] = await Promise.all([
    col("contactMessages")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("contactMessages").countDocuments(filter),
  ]);

  res.json(paginated(data, total, pageInfo));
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

// POST /api/admin/messages/:id/reply  body: { reply }  (admin)
export const replyToMessage = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "message id");
  const text = str(req.body.reply, 3000);
  if (text.length < 2)
    throw new ApiError(400, "Please write your reply first.");

  const existing = await col("contactMessages").findOne({ _id });
  if (!existing) throw new ApiError(404, "Message not found.");

  const now = new Date();
  const replyEntry = {
    text,
    by: req.user?.name || req.user?.email || "Admin",
    at: now,
  };

  const updated = await col("contactMessages").findOneAndUpdate(
    { _id },
    {
      $push: { replies: replyEntry },
      $set: { read: true, repliedAt: now },
    },
    { returnDocument: "after" },
  );

  const item = updated?.value ?? updated;

  // Notify customer in-app if we have their userId or can match by email
  let targetUserId = existing.userId || null;
  if (!targetUserId && existing.email) {
    const matchedUser = await col("users").findOne(
      { email: String(existing.email).toLowerCase() },
      { projection: { _id: 1, id: 1 } },
    );
    if (matchedUser) {
      targetUserId = String(matchedUser.id || matchedUser._id);
    }
  }

  if (targetUserId) {
    await notifyUser(targetUserId, {
      title: existing.subject
        ? `Reply: ${existing.subject}`
        : "Admin replied to your message",
      message: text.slice(0, 220),
      link: "/dashboard/customer/messages",
    });
  }

  res.json({
    message: "Reply sent and saved.",
    item,
  });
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

//customer side reply
// POST /api/messages/:id/reply  body: { reply }  (authenticated customer/owner)
export const replyAsCustomer = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "message id");
  const text = str(req.body.reply, 3000);
  if (text.length < 2) throw new ApiError(400, "Please write your reply first.");

  const existing = await col("contactMessages").findOne({ _id });
  if (!existing) throw new ApiError(404, "Message not found.");

  // Verify the logged-in user owns this message
  const userId = req.user?.id ? String(req.user.id) : null;
  const userEmail = req.user?.email ? String(req.user.email).toLowerCase() : null;
  const isOwner =
    (userId && existing.userId === userId) ||
    (userEmail &&
      (existing.email === userEmail || existing.userEmail === userEmail));

  if (!isOwner) {
    throw new ApiError(403, "You can only reply to your own messages.");
  }

  const now = new Date();
  const replyEntry = {
    text,
    by: req.user?.name || existing.name || userEmail || "Customer",
    role: "customer",
    at: now,
  };

  const updated = await col("contactMessages").findOneAndUpdate(
    { _id },
    {
      $push: { replies: replyEntry },
      // Mark unread again so Admin notices the new customer reply
      $set: { read: false, lastReplyAt: now },
    },
    { returnDocument: "after" },
  );

  const item = updated?.value ?? updated;

  res.json({
    message: "Your reply has been sent.",
    item,
  });
});