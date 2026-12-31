import { col } from "../config/db.js";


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
