// import { col } from "../config/db.js";
// import { env } from "../config/env.js";
// import asyncHandler from "../utils/asyncHandler.js";
// import ApiError from "../utils/ApiError.js";
// import { getPagination, makeCode, paginated, str, toObjectId } from "../utils/helpers.js";
// import { finalizeCheckoutSession, getStripe } from "../services/payment.service.js";

// // POST /api/payments/checkout  (customer) body: { bookingId }
// // The amount is read from our database. Nothing price-related is accepted from the client.
// export const createCheckout = asyncHandler(async (req, res) => {
//   const bookingId = toObjectId(req.body.bookingId, "booking id");

//   const booking = await col("bookings").findOne({ _id: bookingId, customerId: req.user.id });
//   if (!booking) throw new ApiError(404, "Booking not found.");
//   if (booking.status !== "Completed") throw new ApiError(400, "You can pay only after the event is marked Completed.");
//   if (booking.paymentStatus === "Paid") throw new ApiError(400, "This booking is already paid.");

//   const stripe = getStripe();

//   // Re-use a still-open checkout session instead of creating a second one.
//   const pending = await col("transactions").findOne({ bookingId, status: "Pending" });
//   if (pending?.stripeSessionId) {
//     try {
//       const old = await stripe.checkout.sessions.retrieve(pending.stripeSessionId);
//       if (old.status === "open" && old.url) return res.json({ url: old.url });
//       if (old.payment_status === "paid") {
//         await finalizeCheckoutSession(old);
//         throw new ApiError(400, "This booking is already paid.");
//       }
//     } catch (error) {
//       if (error instanceof ApiError) throw error;
//     }
//     await col("transactions").updateOne(
//       { _id: pending._id },
//       { $set: { status: "Failed", note: "Replaced by a new checkout attempt.", updatedAt: new Date() } }
//     );
//   }

//   const transactionId = makeCode("TXN");
//   const session = await stripe.checkout.sessions.create({
//     mode: "payment",
//     client_reference_id: String(bookingId),
//     customer_email: booking.customerEmail,
//     line_items: [
//       {
//         quantity: 1,
//         price_data: {
//           currency: env.currency,
//           unit_amount: Math.round(booking.totalAmount * 100),
//           product_data: {
//             name: `${booking.snapshot.packageName} (${booking.bookingCode})`,
//             description: `${booking.guestCount} guests x ${booking.snapshot.pricePerPerson} per person`,
//           },
//         },
//       },
//     ],
//     metadata: { bookingId: String(bookingId), transactionId },
//     success_url: `${env.clientUrl}/dashboard/customer/payment/success?session_id={CHECKOUT_SESSION_ID}`,
//     cancel_url: `${env.clientUrl}/dashboard/customer/bookings/${bookingId}?payment=cancelled`,
//   });

//   await col("transactions").insertOne({
//     transactionId,
//     bookingId,
//     bookingCode: booking.bookingCode,
//     packageName: booking.snapshot.packageName,
//     customerId: booking.customerId,
//     customerName: booking.customerName,
//     customerEmail: booking.customerEmail,
//     managerId: booking.managerId,
//     managerName: booking.snapshot.businessName,
//     amount: booking.totalAmount,
//     currency: env.currency.toUpperCase(),
//     paymentMethod: "Stripe Checkout",
//     status: "Pending",
//     stripeSessionId: session.id,
//     createdAt: new Date(),
//     updatedAt: new Date(),
//   });
//   await col("bookings").updateOne({ _id: bookingId, paymentStatus: { $ne: "Paid" } }, { $set: { paymentStatus: "Pending" } });

//   res.json({ url: session.url });
// });

// // POST /api/payments/verify  (customer) body: { sessionId }
// // Asks Stripe directly whether the session was paid (server-side verification).
// export const verifyPayment = asyncHandler(async (req, res) => {
//   const sessionId = str(req.body.sessionId, 200);
//   if (!sessionId) throw new ApiError(400, "Session id is required.");

//   const txn = await col("transactions").findOne({ stripeSessionId: sessionId, customerId: req.user.id });
//   if (!txn) throw new ApiError(404, "Transaction not found.");

//   const session = await getStripe().checkout.sessions.retrieve(sessionId);
//   const result = await finalizeCheckoutSession(session);
//   res.json({ ...result, bookingId: txn.bookingId });
// });

// // POST /api/payments/webhook  (Stripe -> server) backup verification
// export const webhook = asyncHandler(async (req, res) => {
//   if (!env.stripeWebhookSecret) return res.status(200).json({ received: true, skipped: true });
//   let event;
//   try {
//     event = getStripe().webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
//   } catch {
//     return res.status(400).json({ message: "Invalid webhook signature." });
//   }
//   if (["checkout.session.completed", "checkout.session.expired", "checkout.session.async_payment_succeeded"].includes(event.type)) {
//     try {
//       await finalizeCheckoutSession(event.data.object);
//     } catch (error) {
//       console.error("Webhook processing error:", error.message);
//     }
//   }
//   res.json({ received: true });
// });

// function transactionFilter(query, base) {
//   const filter = { ...base };
//   const status = str(query.status, 10);
//   if (["Pending", "Paid", "Failed", "Refunded"].includes(status)) filter.status = status;
//   const search = str(query.search, 80);
//   if (search) {
//     const regex = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
//     filter.$or = [{ customerName: regex }, { transactionId: regex }, { bookingCode: regex }];
//   }
//   return filter;
// }

// async function listTransactions(req, res, base) {
//   const filter = transactionFilter(req.query, base);
//   const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 100 });
//   const [data, total] = await Promise.all([
//     col("transactions").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
//     col("transactions").countDocuments(filter),
//   ]);
//   return res.json(paginated(data, total, pageInfo));
// }

// // GET /api/payments/my  (customer)
// export const getMyPayments = asyncHandler((req, res) => listTransactions(req, res, { customerId: req.user.id }));

// // GET /api/payments/manager  (manager) -> transactions + revenue summary
// export const getManagerPayments = asyncHandler(async (req, res) => {
//   const filter = transactionFilter(req.query, { managerId: req.user.id });
//   const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 100 });

//   const [data, total, paidAgg, awaiting] = await Promise.all([
//     col("transactions").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
//     col("transactions").countDocuments(filter),
//     col("transactions")
//       .aggregate([{ $match: { managerId: req.user.id, status: "Paid" } }, { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }])
//       .toArray(),
//     col("bookings")
//       .find({ managerId: req.user.id, status: "Completed", paymentStatus: { $ne: "Paid" } })
//       .sort({ completedAt: -1 })
//       .toArray(),
//   ]);

//   res.json({
//     ...paginated(data, total, pageInfo),
//     summary: {
//       totalReceived: paidAgg[0]?.total || 0,
//       successfulTransactions: paidAgg[0]?.count || 0,
//       pendingAmount: awaiting.reduce((sum, b) => sum + b.totalAmount, 0),
//     },
//     awaitingPayment: awaiting,
//   });
// });

// // GET /api/payments/admin  (admin) -> transactions + summary
// export const getAdminPayments = asyncHandler(async (req, res) => {
//   const filter = transactionFilter(req.query, {});
//   const pageInfo = getPagination(req.query, { defaultLimit: 10, maxLimit: 100 });

//   const [data, total, byStatus, awaiting] = await Promise.all([
//     col("transactions").find(filter).sort({ createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit).toArray(),
//     col("transactions").countDocuments(filter),
//     col("transactions").aggregate([{ $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$amount" } } }]).toArray(),
//     col("bookings").find({ status: "Completed", paymentStatus: { $ne: "Paid" } }).sort({ completedAt: -1 }).limit(50).toArray(),
//   ]);

//   const summary = { Paid: { count: 0, amount: 0 }, Pending: { count: 0, amount: 0 }, Failed: { count: 0, amount: 0 }, Refunded: { count: 0, amount: 0 } };
//   byStatus.forEach((s) => {
//     if (summary[s._id]) summary[s._id] = { count: s.count, amount: s.amount };
//   });

//   res.json({ ...paginated(data, total, pageInfo), summary, awaitingPayment: awaiting });
// });

// // GET /api/payments/:id  (customer / manager owner / admin)
// export const getPaymentById = asyncHandler(async (req, res) => {
//   const _id = toObjectId(req.params.id, "transaction id");
//   const txn = await col("transactions").findOne({ _id });
//   if (!txn) throw new ApiError(404, "Transaction not found.");
//   const { role, id } = req.user;
//   const allowed = role === "admin" || txn.customerId === id || txn.managerId === id;
//   if (!allowed) throw new ApiError(403, "You cannot view this transaction.");
//   res.json(txn);
// });

// test one
import { col } from "../config/db.js";
import { env } from "../config/env.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  getPagination,
  makeCode,
  paginated,
  str,
  toObjectId,
} from "../utils/helpers.js";
import {
  finalizeCheckoutSession,
  getStripe,
} from "../services/payment.service.js";


export const createCheckout = asyncHandler(async (req, res) => {
  const bookingId = toObjectId(req.body.bookingId, "booking id");

  const booking = await col("bookings").findOne({
    _id: bookingId,
    customerId: req.user.id,
  });
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.status !== "Completed") {
    throw new ApiError(
      400,
      "You can pay only after the event is marked Completed.",
    );
  }
  if (booking.paymentStatus === "Paid") {
    throw new ApiError(400, "This booking is already paid.");
  }

  const totalAmount = Number(booking.totalAmount);
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    throw new ApiError(400, "Invalid booking amount.");
  }

  const currency = (env.currency || "usd").toLowerCase();
  const unitAmount = Math.round(totalAmount * 100);
  const stripe = getStripe();

 
  const pending = await col("transactions").findOne({
    bookingId,
    status: "Pending",
  });
  if (pending?.stripeSessionId) {
    try {
      const old = await stripe.checkout.sessions.retrieve(
        pending.stripeSessionId,
      );
      if (old.status === "open" && old.url) {
        return res.json({ url: old.url });
      }
      if (old.payment_status === "paid") {
        await finalizeCheckoutSession(old);
        throw new ApiError(400, "This booking is already paid.");
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
    }
    await col("transactions").updateOne(
      { _id: pending._id },
      {
        $set: {
          status: "Failed",
          note: "Replaced by a new checkout attempt.",
          updatedAt: new Date(),
        },
      },
    );
  }

  const transactionId = makeCode("TXN");
  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: String(bookingId),
      customer_email: booking.customerEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: unitAmount,
            product_data: {
              name: `${booking.snapshot.packageName} (${booking.bookingCode})`,
              description: `${booking.guestCount} guests x ${booking.snapshot.pricePerPerson} per person`,
            },
          },
        },
      ],
      metadata: { bookingId: String(bookingId), transactionId },
      success_url: `${env.clientUrl}/dashboard/customer/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.clientUrl}/dashboard/customer/bookings/${bookingId}?payment=cancelled`,
    });
  } catch (err) {
    console.error("Stripe checkout session error:", err?.message || err);
    throw new ApiError(
      502,
      err?.message || "Failed to initialize Stripe checkout.",
    );
  }

  if (!session?.url) {
    throw new ApiError(502, "Stripe did not return a checkout URL.");
  }

  await col("transactions").insertOne({
    transactionId,
    bookingId,
    bookingCode: booking.bookingCode,
    packageName: booking.snapshot.packageName,
    customerId: booking.customerId,
    customerName: booking.customerName,
    customerEmail: booking.customerEmail,
    managerId: booking.managerId,
    managerName: booking.snapshot.businessName,
    amount: totalAmount,
    currency: currency.toUpperCase(),
    paymentMethod: "Stripe Checkout",
    status: "Pending",
    stripeSessionId: session.id,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await col("bookings").updateOne(
    { _id: bookingId, paymentStatus: { $ne: "Paid" } },
    { $set: { paymentStatus: "Pending", updatedAt: new Date() } },
  );

  res.json({ url: session.url });
});


export const verifyPayment = asyncHandler(async (req, res) => {
  const sessionId = str(req.body.sessionId, 200);
  if (!sessionId) throw new ApiError(400, "Session id is required.");

  const txn = await col("transactions").findOne({
    stripeSessionId: sessionId,
    customerId: req.user.id,
  });
  if (!txn) throw new ApiError(404, "Transaction not found.");

  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const result = await finalizeCheckoutSession(session);
  res.json({ ...result, bookingId: txn.bookingId });
});


export const webhook = asyncHandler(async (req, res) => {
  if (!env.stripeWebhookSecret) {
    return res.status(200).json({ received: true, skipped: true });
  }
  let event;
  try {
    event = getStripe().webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      env.stripeWebhookSecret,
    );
  } catch {
    return res.status(400).json({ message: "Invalid webhook signature." });
  }

  if (
    [
      "checkout.session.completed",
      "checkout.session.expired",
      "checkout.session.async_payment_succeeded",
    ].includes(event.type)
  ) {
    try {
      await finalizeCheckoutSession(event.data.object);
    } catch (error) {
      console.error("Webhook processing error:", error.message);
    }
  }
  res.json({ received: true });
});

function transactionFilter(query, base) {
  const filter = { ...base };
  const status = str(query.status, 10);
  if (["Pending", "Paid", "Failed", "Refunded"].includes(status)) {
    filter.status = status;
  }
  const search = str(query.search, 80);
  if (search) {
    const regex = {
      $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
    filter.$or = [
      { customerName: regex },
      { transactionId: regex },
      { bookingCode: regex },
    ];
  }
  return filter;
}

async function listTransactions(req, res, base) {
  const filter = transactionFilter(req.query, base);
  const pageInfo = getPagination(req.query, {
    defaultLimit: 10,
    maxLimit: 100,
  });
  const [data, total] = await Promise.all([
    col("transactions")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("transactions").countDocuments(filter),
  ]);
  return res.json(paginated(data, total, pageInfo));
}

export const getMyPayments = asyncHandler((req, res) =>
  listTransactions(req, res, { customerId: req.user.id }),
);

export const getManagerPayments = asyncHandler(async (req, res) => {
  const filter = transactionFilter(req.query, { managerId: req.user.id });
  const pageInfo = getPagination(req.query, {
    defaultLimit: 10,
    maxLimit: 100,
  });

  const [data, total, paidAgg, awaiting] = await Promise.all([
    col("transactions")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("transactions").countDocuments(filter),
    col("transactions")
      .aggregate([
        { $match: { managerId: req.user.id, status: "Paid" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    col("bookings")
      .find({
        managerId: req.user.id,
        status: "Completed",
        paymentStatus: { $ne: "Paid" },
      })
      .sort({ completedAt: -1 })
      .toArray(),
  ]);

  res.json({
    ...paginated(data, total, pageInfo),
    summary: {
      totalReceived: paidAgg[0]?.total || 0,
      successfulTransactions: paidAgg[0]?.count || 0,
      pendingAmount: awaiting.reduce((sum, b) => sum + b.totalAmount, 0),
    },
    awaitingPayment: awaiting,
  });
});

export const getAdminPayments = asyncHandler(async (req, res) => {
  const filter = transactionFilter(req.query, {});
  const pageInfo = getPagination(req.query, {
    defaultLimit: 10,
    maxLimit: 100,
  });

  const [data, total, byStatus, awaiting] = await Promise.all([
    col("transactions")
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit)
      .toArray(),
    col("transactions").countDocuments(filter),
    col("transactions")
      .aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$amount" },
          },
        },
      ])
      .toArray(),
    col("bookings")
      .find({ status: "Completed", paymentStatus: { $ne: "Paid" } })
      .sort({ completedAt: -1 })
      .limit(50)
      .toArray(),
  ]);

  const summary = {
    Paid: { count: 0, amount: 0 },
    Pending: { count: 0, amount: 0 },
    Failed: { count: 0, amount: 0 },
    Refunded: { count: 0, amount: 0 },
  };
  byStatus.forEach((s) => {
    if (summary[s._id]) summary[s._id] = { count: s.count, amount: s.amount };
  });

  res.json({
    ...paginated(data, total, pageInfo),
    summary,
    awaitingPayment: awaiting,
  });
});

export const getPaymentById = asyncHandler(async (req, res) => {
  const _id = toObjectId(req.params.id, "transaction id");
  const txn = await col("transactions").findOne({ _id });
  if (!txn) throw new ApiError(404, "Transaction not found.");
  const { role, id } = req.user;
  const allowed =
    role === "admin" || txn.customerId === id || txn.managerId === id;
  if (!allowed) throw new ApiError(403, "You cannot view this transaction.");
  res.json(txn);
});