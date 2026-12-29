import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import { toObjectId } from "../utils/helpers.js";

// GET /api/notifications
export const getNotifications = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    col("notifications").find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20).toArray(),
    col("notifications").countDocuments({ userId: req.user.id, read: false }),
  ]);
  res.json({ items, unread });
});

// PATCH /api/notifications/read-all
export const markAllRead = asyncHandler(async (req, res) => {
  await col("notifications").updateMany({ userId: req.user.id, read: false }, { $set: { read: true } });
  res.json({ message: "All notifications marked as read." });
});

// PATCH /api/notifications/:id/read
export const markRead = asyncHandler(async (req, res) => {
  await col("notifications").updateOne({ _id: toObjectId(req.params.id), userId: req.user.id }, { $set: { read: true } });
  res.json({ message: "Marked as read." });
});
