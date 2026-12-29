import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { str, toObjectId } from "../utils/helpers.js";
import { notifyUser } from "../utils/notify.js";

// POST /api/reviews  (customer) body: { bookingId, rating, comment }
export const createReview = asyncHandler(async (req, res) => {
  const bookingId = toObjectId(req.body.bookingId, "booking id");
  const rating = Number(req.body.rating);
  const comment = str(req.body.comment, 600);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, "Rating must be between 1 and 5.");
  if (comment.length < 5) throw new ApiError(400, "Please write a short review (at least 5 characters).");

  const booking = await col("bookings").findOne({ _id: bookingId, customerId: req.user.id });
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.status !== "Completed") throw new ApiError(400, "You can review only completed events.");

  const existing = await col("reviews").findOne({ bookingId });
  if (existing) throw new ApiError(409, "You already reviewed this booking.");

  await col("reviews").insertOne({
    bookingId,
    packageId: booking.packageId,
    packageName: booking.snapshot.packageName,
    managerId: booking.managerId,
    customerId: req.user.id,
    customerName: req.user.name,
    customerImage: req.user.image,
    rating,
    comment,
    createdAt: new Date(),
  });
  await notifyUser(booking.managerId, {
    title: "New review",
    message: `${req.user.name} rated ${booking.snapshot.packageName} ${rating}/5.`,
    link: "/dashboard/manager/events",
  });
  res.status(201).json({ message: "Thank you for your review!" });
});

// GET /api/reviews/public  (home page testimonials)
export const getPublicReviews = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 6, 12);
  const reviews = await col("reviews").find({ rating: { $gte: 4 } }).sort({ createdAt: -1 }).limit(limit).toArray();
  res.json(reviews);
});
