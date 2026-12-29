import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { isEmail, str } from "../utils/helpers.js";

// POST /api/contact  (public)
export const sendMessage = asyncHandler(async (req, res) => {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120);
  const subject = str(req.body.subject, 120);
  const message = str(req.body.message, 2000);

  if (name.length < 2) throw new ApiError(400, "Please enter your name.");
  if (!isEmail(email)) throw new ApiError(400, "Please enter a valid email address.");
  if (message.length < 10) throw new ApiError(400, "Your message must be at least 10 characters.");

  await col("contactMessages").insertOne({ name, email, subject, message, createdAt: new Date() });
  res.status(201).json({ message: "Thanks! We received your message and will reply soon." });
});
