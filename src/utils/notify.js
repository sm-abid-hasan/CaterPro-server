import { col } from "../config/db.js";

// Creates an in-app notification. It never throws, so it cannot break the main action.
export async function notifyUser(userId, { title, message, link = "" }) {
  try {
    await col("notifications").insertOne({
      userId: String(userId),
      title,
      message,
      link,
      read: false,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Notification failed:", error.message);
  }
}
