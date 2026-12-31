// import Stripe from "stripe";
// import { col } from "../config/db.js";
// import { env } from "../config/env.js";
// import ApiError from "../utils/ApiError.js";
// import { notifyUser } from "../utils/notify.js";

// let stripe = null;
// export function getStripe() {
//   if (!env.stripeSecretKey) throw new ApiError(503, "Online payments are not configured yet.");
//   if (!stripe) stripe = new Stripe(env.stripeSecretKey);
//   return stripe;
// }

// // Reads a Stripe Checkout Session and updates our database.
// // This is the ONLY place where a booking becomes "Paid".
// export async function finalizeCheckoutSession(session) {
//   const transactions = col("transactions");
//   const bookings = col("bookings");

//   const txn = await transactions.findOne({ stripeSessionId: session.id });
//   if (!txn) throw new ApiError(404, "Transaction not found.");
//   if (txn.status === "Paid") return { status: "Paid", transactionId: txn.transactionId };

//   if (session.payment_status === "paid") {
//     const booking = await bookings.findOne({ _id: txn.bookingId });
//     const expectedAmount = Math.round((booking?.totalAmount || 0) * 100);
//     const amountMatches =
//       booking && session.amount_total === expectedAmount && session.currency === env.currency;

//     if (!amountMatches) {
//       await transactions.updateOne(
//         { _id: txn._id },
//         { $set: { status: "Failed", note: "Paid amount did not match the booking total.", updatedAt: new Date() } }
//       );
//       return { status: "Failed", transactionId: txn.transactionId };
//     }

//     // Atomic update: only one successful payment per booking can ever win.
//     const updated = await bookings.findOneAndUpdate(
//       { _id: txn.bookingId, status: "Completed", paymentStatus: { $ne: "Paid" } },
//       { $set: { paymentStatus: "Paid", paidAt: new Date(), transactionId: txn.transactionId } },
//       { returnDocument: "after" }
//     );

//     if (!updated) {
//       await transactions.updateOne(
//         { _id: txn._id },
//         { $set: { status: "Failed", note: "This booking was already paid. Contact support for a refund.", updatedAt: new Date() } }
//       );
//       return { status: "Failed", transactionId: txn.transactionId };
//     }

//     await transactions.updateOne(
//       { _id: txn._id },
//       {
//         $set: {
//           status: "Paid",
//           paidAt: new Date(),
//           paymentMethod: `${(session.payment_method_types?.[0] || "card").toUpperCase()} (Stripe)`,
//           paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : "",
//           updatedAt: new Date(),
//         },
//       }
//     );

//     await Promise.all([
//       notifyUser(updated.customerId, {
//         title: "Payment successful",
//         message: `Your payment for ${updated.snapshot.packageName} (${updated.bookingCode}) was received. Thank you!`,
//         link: `/dashboard/customer/bookings/${updated._id}`,
//       }),
//       notifyUser(updated.managerId, {
//         title: "Payment received",
//         message: `${updated.customerName} paid BDT ${updated.totalAmount.toLocaleString()} for ${updated.bookingCode}.`,
//         link: "/dashboard/manager/payments",
//       }),
//     ]);
//     return { status: "Paid", transactionId: txn.transactionId };
//   }

//   if (session.status === "expired") {
//     await transactions.updateOne(
//       { _id: txn._id, status: "Pending" },
//       { $set: { status: "Failed", note: "Checkout session expired.", updatedAt: new Date() } }
//     );
//     await bookings.updateOne(
//       { _id: txn.bookingId, paymentStatus: { $ne: "Paid" } },
//       { $set: { paymentStatus: "Failed" } }
//     );
//     return { status: "Failed", transactionId: txn.transactionId };
//   }

//   return { status: "Pending", transactionId: txn.transactionId };
// }



// Test one
import { col } from "../config/db.js";
import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { notifyUser } from "../utils/notify.js";

function getSslBaseUrl() {
  return env.sslIsLive
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

export function assertSslConfig() {
  if (!env.sslStoreId || !env.sslStorePassword) {
    throw new ApiError(503, "SSLCommerz payments are not configured yet.");
  }
}

export function getServerBaseUrl(req) {
  if (env.serverUrl) return env.serverUrl;
  const proto = req.get("x-forwarded-proto") || req.protocol || "https";
  const host = req.get("host");
  return `${proto}://${host}`;
}

export async function createSslCommerzSession({
  booking,
  transactionId,
  serverBaseUrl,
}) {
  assertSslConfig();

  const totalAmount = Number(booking.totalAmount);
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    throw new ApiError(400, "Invalid booking amount.");
  }

  const params = new URLSearchParams({
    store_id: env.sslStoreId,
    store_passwd: env.sslStorePassword,
    total_amount: totalAmount.toFixed(2),
    currency: "BDT",
    tran_id: transactionId,
    success_url: `${serverBaseUrl}/api/payments/sslcommerz/success`,
    fail_url: `${serverBaseUrl}/api/payments/sslcommerz/fail`,
    cancel_url: `${serverBaseUrl}/api/payments/sslcommerz/cancel`,
    ipn_url: `${serverBaseUrl}/api/payments/sslcommerz/ipn`,
    shipping_method: "NO",
    product_name: `${booking.snapshot.packageName} (${booking.bookingCode})`,
    product_category: booking.snapshot.category || "Catering",
    product_profile: "non-physical-goods",
    cus_name: booking.customerName || "Customer",
    cus_email: booking.customerEmail || "customer@example.com",
    cus_add1: booking.eventLocation || "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: booking.customerPhone || "01700000000",
    value_a: String(booking._id),
    value_b: transactionId,
  });

  const response = await fetch(`${getSslBaseUrl()}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  const data = await response.json().catch(() => null);
  if (
    !response.ok ||
    !data ||
    data.status !== "SUCCESS" ||
    !data.GatewayPageURL
  ) {
    const reason =
      data?.failedreason || "Failed to initialize SSLCommerz payment.";
    throw new ApiError(502, reason);
  }

  return {
    gatewayUrl: data.GatewayPageURL,
    sessionKey: data.sessionkey || "",
  };
}

export async function validateSslCommerzValId(valId) {
  assertSslConfig();
  const url = new URL(
    `${getSslBaseUrl()}/validator/api/validationserverAPI.php`,
  );
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", env.sslStoreId);
  url.searchParams.set("store_passwd", env.sslStorePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url.toString());
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

export async function finalizeSslCommerzPayment(payload = {}) {
  const transactions = col("transactions");
  const bookings = col("bookings");

  const tranId = String(payload.tran_id || "").trim();
  const valId = String(payload.val_id || "").trim();
  if (!tranId) {
    return {
      status: "Failed",
      bookingId: null,
      reason: "Missing transaction id.",
    };
  }

  const txn = await transactions.findOne({ transactionId: tranId });
  if (!txn) {
    return {
      status: "Failed",
      bookingId: null,
      reason: "Transaction not found.",
    };
  }

  if (txn.status === "Paid") {
    return {
      status: "Paid",
      bookingId: String(txn.bookingId),
      transactionId: txn.transactionId,
    };
  }

  const booking = await bookings.findOne({ _id: txn.bookingId });
  if (!booking) {
    return {
      status: "Failed",
      bookingId: String(txn.bookingId),
      reason: "Booking not found.",
    };
  }

  let validation = null;
  if (valId) {
    validation = await validateSslCommerzValId(valId);
  }

  const validStatus =
    validation?.status === "VALID" || validation?.status === "VALIDATED";
  const paidAmount = Number(validation?.amount ?? payload.amount ?? 0);
  const expectedAmount = Number(booking.totalAmount);
  const amountMatches = Math.abs(paidAmount - expectedAmount) < 0.01;
  const currencyMatches =
    String(validation?.currency || payload.currency || "BDT").toUpperCase() ===
    "BDT";
  const tranMatches = !validation?.tran_id || validation.tran_id === tranId;

  if (!validStatus || !amountMatches || !currencyMatches || !tranMatches) {
    await transactions.updateOne(
      { _id: txn._id },
      {
        $set: {
          status: "Failed",
          note: "SSLCommerz payment validation failed or amount mismatched.",
          updatedAt: new Date(),
        },
      },
    );
    await bookings.updateOne(
      { _id: booking._id, paymentStatus: { $ne: "Paid" } },
      { $set: { paymentStatus: "Failed", updatedAt: new Date() } },
    );
    return {
      status: "Failed",
      bookingId: String(booking._id),
      transactionId: txn.transactionId,
    };
  }

  const updated = await bookings.findOneAndUpdate(
    { _id: booking._id, status: "Completed", paymentStatus: { $ne: "Paid" } },
    {
      $set: {
        paymentStatus: "Paid",
        paidAt: new Date(),
        transactionId: txn.transactionId,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    await transactions.updateOne(
      { _id: txn._id },
      {
        $set: {
          status: "Failed",
          note: "This booking was already paid.",
          updatedAt: new Date(),
        },
      },
    );
    return {
      status: "Failed",
      bookingId: String(booking._id),
      transactionId: txn.transactionId,
    };
  }

  const method = String(
    validation?.card_type || payload.card_type || "SSLCommerz",
  ).toUpperCase();

  await transactions.updateOne(
    { _id: txn._id },
    {
      $set: {
        status: "Paid",
        paidAt: new Date(),
        paymentMethod: `${method} (SSLCommerz)`,
        valId,
        bankTranId: String(
          validation?.bank_tran_id || payload.bank_tran_id || "",
        ),
        updatedAt: new Date(),
      },
    },
  );

  await Promise.all([
    notifyUser(updated.customerId, {
      title: "Payment successful",
      message: `Your BDT ${updated.totalAmount.toLocaleString()} payment for ${updated.snapshot.packageName} (${updated.bookingCode}) was received.`,
      link: `/dashboard/customer/bookings/${updated._id}`,
    }),
    notifyUser(updated.managerId, {
      title: "Payment received",
      message: `${updated.customerName} paid BDT ${updated.totalAmount.toLocaleString()} for ${updated.bookingCode}.`,
      link: "/dashboard/manager/payments",
    }),
  ]);

  return {
    status: "Paid",
    bookingId: String(updated._id),
    transactionId: txn.transactionId,
  };
}

export async function markSslCommerzFailed(
  tranId,
  note = "Payment was not completed.",
) {
  if (!tranId) return null;
  const txn = await col("transactions").findOne({
    transactionId: String(tranId).trim(),
  });
  if (!txn || txn.status === "Paid")
    return txn?.bookingId ? String(txn.bookingId) : null;

  await col("transactions").updateOne(
    { _id: txn._id },
    { $set: { status: "Failed", note, updatedAt: new Date() } },
  );
  await col("bookings").updateOne(
    { _id: txn.bookingId, paymentStatus: { $ne: "Paid" } },
    { $set: { paymentStatus: "Failed", updatedAt: new Date() } },
  );
  return String(txn.bookingId);
}
