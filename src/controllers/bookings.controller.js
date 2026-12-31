//Corrected
// import { col } from "../config/db.js";
// import asyncHandler from "../utils/asyncHandler.js";
// import ApiError from "../utils/ApiError.js";
// import { escapeRegex, getPagination, makeCode, paginated, round2, str, toObjectId } from "../utils/helpers.js";
// import { notifyUser } from "../utils/notify.js";
// import { BOOKING_STATUSES, EVENT_FLOW, publicPackageFilter } from "../utils/queries.js";
// import { validateBookingInput } from "../validators/booking.validator.js";

// // Builds a safe MongoDB filter from query-string values.
// function buildFilter(query, base = {}) {
//   const filter = { ...base };

//   const status = str(query.status, 100);
//   if (status) {
//     const list = status.split(",").map((s) => s.trim()).filter((s) => BOOKING_STATUSES.includes(s));
//     if (list.length) filter.status = { $in: list };
//   }

//   const paymentStatus = str(query.paymentStatus, 20);
//   if (["Pending", "Paid", "Failed", "Refunded"].includes(paymentStatus)) filter.paymentStatus = paymentStatus;

//   const search = str(query.search, 100);
//   if (search) filter.customerName = { $regex: escapeRegex(search), $options: "i" };

//   const managerId = str(query.managerId, 40);
//   if (managerId) filter.managerId = managerId;

//   const dateFrom = str(query.dateFrom, 10);
//   const dateTo = str(query.dateTo, 10);
//   if (dateFrom || dateTo) {
//     filter.eventDate = {};
//     if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) filter.eventDate.$gte = dateFrom;
//     if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) filter.eventDate.$lte = dateTo;
//     if (!Object.keys(filter.eventDate).length) delete filter.eventDate;
//   }

//   if (str(query.awaitingPayment, 5) === "true") {
//     filter.status = "Completed";
//     filter.paymentStatus = { $ne: "Paid" };
//   }
//   if (str(query.flagged, 5) === "true") {
//     filter.$or = [{ "flagged.at": { $exists: true } }, { "reported.at": { $exists: true } }];
//   }
//   return filter;
// }

// async function listBookings(req, res, base, defaultSort = { createdAt: -1 }) {
//   const filter = buildFilter(req.query, base);
//   const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 100 });
//   const [data, total] = await Promise.all([
//     col("bookings").find(filter).sort(defaultSort).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
//     col("bookings").countDocuments(filter),
//   ]);
//   res.json(paginated(data, total, pageInfo));
// }

// // ---------------------------------------------------------------- customer

// // POST /api/bookings  (customer)
// export const createBooking = asyncHandler(async (req, res) => {
//   const packageId = toObjectId(req.body.packageId, "package id");
//   const pkg = await col("packages").findOne({ _id: packageId, ...publicPackageFilter });
//   if (!pkg) throw new ApiError(404, "This package is not available for booking.");

//   const input = validateBookingInput(req.body, pkg);

//   // The total is ALWAYS calculated on the server from the database price.
//   const totalAmount = round2(pkg.pricePerPerson * input.guestCount);
//   const now = new Date();

//   const doc = {
//     bookingCode: makeCode("CP"),
//     customerId: req.user.id,
//     customerName: req.user.name,
//     customerEmail: req.user.email,
//     customerPhone: input.contactPhone,
//     packageId: pkg._id,
//     managerId: pkg.managerId,
//     snapshot: {
//       packageName: pkg.name,
//       packageImage: pkg.image,
//       category: pkg.category,
//       pricePerPerson: pkg.pricePerPerson,
//       minGuests: pkg.minGuests,
//       menuItems: pkg.menuItems,
//       businessName: pkg.businessName || pkg.managerName,
//       managerName: pkg.managerName,
//     },
//     eventType: input.eventType,
//     eventDate: input.eventDate,
//     eventLocation: input.eventLocation,
//     guestCount: input.guestCount,
//     specialInstructions: input.specialInstructions,
//     totalAmount,
//     status: "Pending",
//     paymentStatus: "Pending",
//     timeline: [{ status: "Pending", at: now, note: "Booking request submitted" }],
//     createdAt: now,
//     updatedAt: now,
//   };

//   const result = await col("bookings").insertOne(doc);
//   await notifyUser(pkg.managerId, {
//     title: "New booking request",
//     message: `${req.user.name} requested ${pkg.name} for ${input.guestCount} guests on ${input.eventDate}.`,
//     link: "/dashboard/manager/bookings",
//   });

//   res.status(201).json({ message: "Booking request submitted.", booking: { ...doc, _id: result.insertedId } });
// });

// // GET /api/bookings/my  (customer)
// export const getMyBookings = asyncHandler(async (req, res) => {
//   await listBookings(req, res, { customerId: req.user.id });
// });

// // PATCH /api/bookings/:id/cancel  (customer, only while Pending)
// export const cancelBooking = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const now = new Date();
//   const updated = await col("bookings").findOneAndUpdate(
//     { _id, customerId: req.user.id, status: "Pending" },
//     {
//       $set: { status: "Cancelled", updatedAt: now },
//       $push: { timeline: { status: "Cancelled", at: now, note: "Cancelled by customer" } },
//     },
//     { returnDocument: "after" }
//   );
//   if (!updated) throw new ApiError(400, "Only your own pending requests can be cancelled.");

//   await notifyUser(updated.managerId, {
//     title: "Booking cancelled",
//     message: `${updated.customerName} cancelled request ${updated.bookingCode}.`,
//     link: "/dashboard/manager/bookings",
//   });
//   res.json({ message: "Booking request cancelled." });
// });

// // POST /api/bookings/:id/report  (customer)
// export const reportIssue = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const reason = str(req.body.reason, 500);
//   if (reason.length < 10) throw new ApiError(400, "Please describe the issue (at least 10 characters).");
//   const result = await col("bookings").updateOne(
//     { _id, customerId: req.user.id },
//     { $set: { reported: { reason, at: new Date() } } }
//   );
//   if (!result.matchedCount) throw new ApiError(404, "Booking not found.");
//   res.json({ message: "Issue reported. Our team will review it." });
// });

// // ---------------------------------------------------------------- manager

// // GET /api/bookings/manager  (manager)  e.g. ?status=Confirmed,Preparation
// export const getManagerBookings = asyncHandler(async (req, res) => {
//   await listBookings(req, res, { managerId: req.user.id });
// });

// // PATCH /api/bookings/:id/decision  (manager) body: { action: "accept" | "reject", note }
// export const decideBooking = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const action = str(req.body.action, 10);
//   const note = str(req.body.note, 300);
//   if (!["accept", "reject"].includes(action)) throw new ApiError(400, "Action must be accept or reject.");

//   const status = action === "accept" ? "Confirmed" : "Rejected";
//   const now = new Date();
//   const updated = await col("bookings").findOneAndUpdate(
//     { _id, managerId: req.user.id, status: "Pending" },
//     {
//       $set: { status, updatedAt: now },
//       $push: { timeline: { status, at: now, note: note || (action === "accept" ? "Accepted by caterer" : "Rejected by caterer") } },
//     },
//     { returnDocument: "after" }
//   );
//   if (!updated) throw new ApiError(400, "Only your own pending requests can be accepted or rejected.");

//   await notifyUser(updated.customerId, {
//     title: action === "accept" ? "Booking accepted" : "Booking rejected",
//     message:
//       action === "accept"
//         ? `${updated.snapshot.businessName} accepted your booking ${updated.bookingCode}. No payment is needed now.`
//         : `${updated.snapshot.businessName} could not accept your booking ${updated.bookingCode}.${note ? ` Reason: ${note}` : ""}`,
//     link: `/dashboard/customer/bookings/${updated._id}`,
//   });
//   res.json({ message: `Booking ${status.toLowerCase()}.` });
// });

// // PATCH /api/bookings/:id/progress  (manager) body: { status } - must be the next step
// export const updateProgress = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const nextStatus = str(req.body.status, 20);

//   const booking = await col("bookings").findOne({ _id, managerId: req.user.id });
//   if (!booking) throw new ApiError(404, "Booking not found.");

//   const currentIndex = EVENT_FLOW.indexOf(booking.status);
//   if (currentIndex === -1) throw new ApiError(400, "Only confirmed events can be updated.");
//   if (EVENT_FLOW[currentIndex + 1] !== nextStatus) {
//     throw new ApiError(400, `The next step after "${booking.status}" is "${EVENT_FLOW[currentIndex + 1] || "none"}".`);
//   }

//   const now = new Date();
//   const set = { status: nextStatus, updatedAt: now };
//   if (nextStatus === "Completed") set.completedAt = now;

//   const updated = await col("bookings").findOneAndUpdate(
//     { _id, managerId: req.user.id, status: booking.status },
//     { $set: set, $push: { timeline: { status: nextStatus, at: now, note: `Event moved to ${nextStatus}` } } },
//     { returnDocument: "after" }
//   );
//   if (!updated) throw new ApiError(409, "This booking was just updated. Please refresh.");

//   await notifyUser(updated.customerId, {
//     title: nextStatus === "Completed" ? "Event completed - payment due" : `Event update: ${nextStatus}`,
//     message:
//       nextStatus === "Completed"
//         ? `Your catering service ${updated.bookingCode} is complete. You can now pay BDT ${updated.totalAmount.toLocaleString()}.`
//         : `Your booking ${updated.bookingCode} is now in "${nextStatus}".`,
//     link: `/dashboard/customer/bookings/${updated._id}`,
//   });
//   res.json({ message: `Event moved to ${nextStatus}.` });
// });

// // ---------------------------------------------------------------- admin

// // GET /api/bookings/admin  (admin)
// export const getAllBookings = asyncHandler(async (req, res) => {
//   await listBookings(req, res, {});
// });

// // PATCH /api/bookings/:id/flag  (admin) body: { flagged: boolean, note }
// export const flagBooking = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const flagged = req.body.flagged === true;
//   const note = str(req.body.note, 300);
//   const update = flagged
//     ? { $set: { flagged: { note: note || "Flagged for review", at: new Date(), by: req.user.id } } }
//     : { $unset: { flagged: "", reported: "" } };
//   const result = await col("bookings").updateOne({ _id }, update);
//   if (!result.matchedCount) throw new ApiError(404, "Booking not found.");
//   res.json({ message: flagged ? "Booking flagged." : "Flag cleared." });
// });

// // PATCH /api/bookings/:id/admin-cancel  (admin) - for fraudulent / inappropriate bookings
// export const adminCancelBooking = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const reason = str(req.body.reason, 300) || "Cancelled by admin";
//   const now = new Date();
//   const updated = await col("bookings").findOneAndUpdate(
//     { _id, status: { $in: ["Pending", "Confirmed", "Preparation", "In Progress"] }, paymentStatus: { $ne: "Paid" } },
//     { $set: { status: "Cancelled", updatedAt: now }, $push: { timeline: { status: "Cancelled", at: now, note: reason } } },
//     { returnDocument: "after" }
//   );
//   if (!updated) throw new ApiError(400, "This booking can no longer be cancelled.");
//   await Promise.all([
//     notifyUser(updated.customerId, { title: "Booking cancelled by admin", message: `${updated.bookingCode}: ${reason}`, link: `/dashboard/customer/bookings/${updated._id}` }),
//     notifyUser(updated.managerId, { title: "Booking cancelled by admin", message: `${updated.bookingCode}: ${reason}`, link: "/dashboard/manager/bookings" }),
//   ]);
//   res.json({ message: "Booking cancelled." });
// });

// // ---------------------------------------------------------------- shared

// // GET /api/bookings/:id  (customer owner, manager owner, admin)
// export const getBookingById = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "booking id");
//   const booking = await col("bookings").findOne({ _id });
//   if (!booking) throw new ApiError(404, "Booking not found.");

//   const { role, id } = req.user;
//   const allowed =
//     role === "admin" || (role === "customer" && booking.customerId === id) || (role === "manager" && booking.managerId === id);
//   if (!allowed) throw new ApiError(403, "You cannot view this booking.");

//   const [transactions, review] = await Promise.all([
//     col("transactions").find({ bookingId: _id }).sort({ createdAt: -1 }).toArray(),
//     col("reviews").findOne({ bookingId: _id }),
//   ]);
//   res.json({ ...booking, transactions, review });
// });

//on test
import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  escapeRegex,
  getPagination,
  makeCode,
  paginated,
  round2,
  str,
  toObjectId,
} from "../utils/helpers.js";
import { notifyUser } from "../utils/notify.js";
import {
  BOOKING_STATUSES,
  EVENT_FLOW,
  publicPackageFilter,
} from "../utils/queries.js";
import { validateBookingInput } from "../validators/booking.validator.js";

const APP_TIME_ZONE = "Asia/Dhaka";

function formatDateInTimeZone(date, timeZone = APP_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day) return "";
  return `${year}-${month}-${day}`;
}

function toDateIso(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);
    if (match) return match[1];
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return formatDateInTimeZone(parsed);
}

// Builds a safe MongoDB filter from query-string values.
function buildFilter(query, base = {}) {
  const filter = { ...base };

  const status = str(query.status, 100);
  if (status) {
    const list = status
      .split(",")
      .map((s) => s.trim())
      .filter((s) => BOOKING_STATUSES.includes(s));
    if (list.length) filter.status = { $in: list };
  }

  const paymentStatus = str(query.paymentStatus, 20);
  if (["Pending", "Paid", "Failed", "Refunded"].includes(paymentStatus)) {
    filter.paymentStatus = paymentStatus;
  }

  const search = str(query.search, 100);
  if (search) {
    filter.customerName = { $regex: escapeRegex(search), $options: "i" };
  }

  const managerId = str(query.managerId, 40);
  if (managerId) filter.managerId = managerId;

  const dateFrom = str(query.dateFrom, 10);
  const dateTo = str(query.dateTo, 10);
  if (dateFrom || dateTo) {
    filter.eventDate = {};
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) filter.eventDate.$gte = dateFrom;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) filter.eventDate.$lte = dateTo;
    if (!Object.keys(filter.eventDate).length) delete filter.eventDate;
  }

  if (str(query.awaitingPayment, 5) === "true") {
    filter.status = "Completed";
    filter.paymentStatus = { $ne: "Paid" };
  }
  if (str(query.flagged, 5) === "true") {
    filter.$or = [
      { "flagged.at": { $exists: true } },
      { "reported.at": { $exists: true } },
    ];
  }
  return filter;
}

async function listBookings(req, res, base, defaultSort = { createdAt: -1 }) {
  const filter = buildFilter(req.query, base);
  const pageInfo = getPagination(req.query, {
    defaultLimit: 10,
    maxLimit: 100,
  });
  const [data, total] = await Promise.all([
    col("bookings")
      .find(filter)
      .sort(defaultSort)
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("bookings").countDocuments(filter),
  ]);
  res.json(paginated(data, total, pageInfo));
}

// ---------------------------------------------------------------- customer

// POST /api/bookings  (customer)
export const createBooking = asyncHandler(async (req, res) => {
  const packageId = toObjectId(req.body.packageId, "package id");
  const pkg = await col("packages").findOne({
    _id: packageId,
    ...publicPackageFilter,
  });
  if (!pkg)
    throw new ApiError(404, "This package is not available for booking.");

  const input = validateBookingInput(req.body, pkg);

  // The total is ALWAYS calculated on the server from the database price.
  const totalAmount = round2(pkg.pricePerPerson * input.guestCount);
  const now = new Date();

  const doc = {
    bookingCode: makeCode("CP"),
    customerId: req.user.id,
    customerName: req.user.name,
    customerEmail: req.user.email,
    customerPhone: input.contactPhone,
    packageId: pkg._id,
    managerId: pkg.managerId,
    snapshot: {
      packageName: pkg.name,
      packageImage: pkg.image,
      category: pkg.category,
      pricePerPerson: pkg.pricePerPerson,
      minGuests: pkg.minGuests,
      menuItems: pkg.menuItems,
      businessName: pkg.businessName || pkg.managerName,
      managerName: pkg.managerName,
    },
    eventType: input.eventType,
    eventDate: input.eventDate,
    eventLocation: input.eventLocation,
    guestCount: input.guestCount,
    specialInstructions: input.specialInstructions,
    totalAmount,
    status: "Pending",
    paymentStatus: "Pending",
    timeline: [
      { status: "Pending", at: now, note: "Booking request submitted" },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const result = await col("bookings").insertOne(doc);
  await notifyUser(pkg.managerId, {
    title: "New booking request",
    message: `${req.user.name} requested ${pkg.name} for ${input.guestCount} guests on ${input.eventDate}.`,
    link: "/dashboard/manager/bookings",
  });

  res.status(201).json({
    message: "Booking request submitted.",
    booking: { ...doc, _id: result.insertedId },
  });
});

// GET /api/bookings/my  (customer)
export const getMyBookings = asyncHandler(async (req, res) => {
  await listBookings(req, res, { customerId: req.user.id });
});

// PATCH /api/bookings/:id/cancel  (customer, only while Pending)
export const cancelBooking = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const now = new Date();
  const updated = await col("bookings").findOneAndUpdate(
    { _id, customerId: req.user.id, status: "Pending" },
    {
      $set: { status: "Cancelled", updatedAt: now },
      $push: {
        timeline: {
          status: "Cancelled",
          at: now,
          note: "Cancelled by customer",
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError(400, "Only your own pending requests can be cancelled.");
  }

  await notifyUser(updated.managerId, {
    title: "Booking cancelled",
    message: `${updated.customerName} cancelled request ${updated.bookingCode}.`,
    link: "/dashboard/manager/bookings",
  });
  res.json({ message: "Booking request cancelled." });
});

// POST /api/bookings/:id/report  (customer)
export const reportIssue = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const reason = str(req.body.reason, 500);
  if (reason.length < 10) {
    throw new ApiError(
      400,
      "Please describe the issue (at least 10 characters).",
    );
  }
  const result = await col("bookings").updateOne(
    { _id, customerId: req.user.id },
    { $set: { reported: { reason, at: new Date() } } },
  );
  if (!result.matchedCount) throw new ApiError(404, "Booking not found.");
  res.json({ message: "Issue reported. Our team will review it." });
});

// ---------------------------------------------------------------- manager

// GET /api/bookings/manager  (manager)  e.g. ?status=Confirmed,Preparation
export const getManagerBookings = asyncHandler(async (req, res) => {
  await listBookings(req, res, { managerId: req.user.id });
});

// PATCH /api/bookings/:id/decision  (manager) body: { action: "accept" | "reject", note }
export const decideBooking = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const action = str(req.body.action, 10);
  const note = str(req.body.note, 300);
  if (!["accept", "reject"].includes(action)) {
    throw new ApiError(400, "Action must be accept or reject.");
  }

  const status = action === "accept" ? "Confirmed" : "Rejected";
  const now = new Date();
  const updated = await col("bookings").findOneAndUpdate(
    { _id, managerId: req.user.id, status: "Pending" },
    {
      $set: { status, updatedAt: now },
      $push: {
        timeline: {
          status,
          at: now,
          note:
            note ||
            (action === "accept"
              ? "Accepted by caterer"
              : "Rejected by caterer"),
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError(
      400,
      "Only your own pending requests can be accepted or rejected.",
    );
  }

  await notifyUser(updated.customerId, {
    title: action === "accept" ? "Booking accepted" : "Booking rejected",
    message:
      action === "accept"
        ? `${updated.snapshot.businessName} accepted your booking ${updated.bookingCode}. No payment is needed now.`
        : `${updated.snapshot.businessName} could not accept your booking ${updated.bookingCode}.${note ? ` Reason: ${note}` : ""}`,
    link: `/dashboard/customer/bookings/${updated._id}`,
  });
  res.json({ message: `Booking ${status.toLowerCase()}.` });
});

// PATCH /api/bookings/:id/progress  (manager) body: { status } - must be the next step
export const updateProgress = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const nextStatus = str(req.body.status, 20);

  const booking = await col("bookings").findOne({
    _id,
    managerId: req.user.id,
  });
  if (!booking) throw new ApiError(404, "Booking not found.");

  const currentIndex = EVENT_FLOW.indexOf(booking.status);
  if (currentIndex === -1) {
    throw new ApiError(400, "Only confirmed events can be updated.");
  }
  if (EVENT_FLOW[currentIndex + 1] !== nextStatus) {
    throw new ApiError(
      400,
      `The next step after "${booking.status}" is "${EVENT_FLOW[currentIndex + 1] || "none"}".`,
    );
  }

  if (nextStatus === "Completed") {
    const eventIso = toDateIso(booking.eventDate);
    const todayIso = formatDateInTimeZone(new Date());
    if (eventIso && todayIso < eventIso) {
      throw new ApiError(
        400,
        "You can mark an event as Completed on or after the event date.",
      );
    }
  }

  const now = new Date();
  const set = { status: nextStatus, updatedAt: now };
  if (nextStatus === "Completed") set.completedAt = now;

  const updated = await col("bookings").findOneAndUpdate(
    { _id, managerId: req.user.id, status: booking.status },
    {
      $set: set,
      $push: {
        timeline: {
          status: nextStatus,
          at: now,
          note: `Event moved to ${nextStatus}`,
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError(409, "This booking was just updated. Please refresh.");
  }

  await notifyUser(updated.customerId, {
    title:
      nextStatus === "Completed"
        ? "Event completed - payment due"
        : `Event update: ${nextStatus}`,
    message:
      nextStatus === "Completed"
        ? `Your catering service ${updated.bookingCode} is complete. You can now pay BDT ${updated.totalAmount.toLocaleString()}.`
        : `Your booking ${updated.bookingCode} is now in "${nextStatus}".`,
    link: `/dashboard/customer/bookings/${updated._id}`,
  });
  res.json({ message: `Event moved to ${nextStatus}.` });
});

// ---------------------------------------------------------------- admin

// GET /api/bookings/admin  (admin)
export const getAllBookings = asyncHandler(async (req, res) => {
  await listBookings(req, res, {});
});

// PATCH /api/bookings/:id/flag  (admin) body: { flagged: boolean, note }
export const flagBooking = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const flagged = req.body.flagged === true;
  const note = str(req.body.note, 300);
  const update = flagged
    ? {
        $set: {
          flagged: {
            note: note || "Flagged for review",
            at: new Date(),
            by: req.user.id,
          },
        },
      }
    : { $unset: { flagged: "", reported: "" } };
  const result = await col("bookings").updateOne({ _id }, update);
  if (!result.matchedCount) throw new ApiError(404, "Booking not found.");
  res.json({ message: flagged ? "Booking flagged." : "Flag cleared." });
});

// PATCH /api/bookings/:id/admin-cancel  (admin) - for fraudulent / inappropriate bookings
export const adminCancelBooking = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const reason = str(req.body.reason, 300) || "Cancelled by admin";
  const now = new Date();
  const updated = await col("bookings").findOneAndUpdate(
    {
      _id,
      status: { $in: ["Pending", "Confirmed", "Preparation", "In Progress"] },
      paymentStatus: { $ne: "Paid" },
    },
    {
      $set: { status: "Cancelled", updatedAt: now },
      $push: {
        timeline: { status: "Cancelled", at: now, note: reason },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError(400, "This booking can no longer be cancelled.");
  }
  await Promise.all([
    notifyUser(updated.customerId, {
      title: "Booking cancelled by admin",
      message: `${updated.bookingCode}: ${reason}`,
      link: `/dashboard/customer/bookings/${updated._id}`,
    }),
    notifyUser(updated.managerId, {
      title: "Booking cancelled by admin",
      message: `${updated.bookingCode}: ${reason}`,
      link: "/dashboard/manager/bookings",
    }),
  ]);
  res.json({ message: "Booking cancelled." });
});

// ---------------------------------------------------------------- shared

// GET /api/bookings/:id  (customer owner, manager owner, admin)
export const getBookingById = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "booking id");
  const booking = await col("bookings").findOne({ _id });
  if (!booking) throw new ApiError(404, "Booking not found.");

  const { role, id } = req.user;
  const allowed =
    role === "admin" ||
    (role === "customer" && booking.customerId === id) ||
    (role === "manager" && booking.managerId === id);
  if (!allowed) throw new ApiError(403, "You cannot view this booking.");

  const [transactions, review] = await Promise.all([
    col("transactions")
      .find({ bookingId: _id })
      .sort({ createdAt: -1 })
      .toArray(),
    col("reviews").findOne({ bookingId: _id }),
  ]);
  res.json({ ...booking, transactions, review });
});