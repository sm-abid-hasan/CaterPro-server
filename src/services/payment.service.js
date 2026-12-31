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
import Stripe from "stripe";
import { col } from "../config/db.js";
import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { notifyUser } from "../utils/notify.js";

let stripe = null;

export function getStripe() {
  if (!env.stripeSecretKey) {
    throw new ApiError(503, "Stripe payments are not configured yet.");
  }
  if (!stripe) {
    stripe = new Stripe(env.stripeSecretKey);
  }
  return stripe;
}


export async function finalizeCheckoutSession(session) {
  const transactions = col("transactions");
  const bookings = col("bookings");

  const txn = await transactions.findOne({ stripeSessionId: session.id });
  if (!txn) {
    throw new ApiError(404, "Transaction not found.");
  }
  if (txn.status === "Paid") {
    return { status: "Paid", transactionId: txn.transactionId };
  }

  if (session.payment_status === "paid") {
    const booking = await bookings.findOne({ _id: txn.bookingId });
    const expectedAmount = Math.round(Number(booking?.totalAmount || 0) * 100);
    const expectedCurrency = (env.currency || "usd").toLowerCase();
    const sessionCurrency = String(session.currency || "").toLowerCase();

    const amountMatches =
      booking &&
      session.amount_total === expectedAmount &&
      sessionCurrency === expectedCurrency;

    if (!amountMatches) {
      await transactions.updateOne(
        { _id: txn._id },
        {
          $set: {
            status: "Failed",
            note: "Paid amount or currency did not match the booking total.",
            updatedAt: new Date(),
          },
        },
      );
      return { status: "Failed", transactionId: txn.transactionId };
    }

   
    const updated = await bookings.findOneAndUpdate(
      {
        _id: txn.bookingId,
        status: "Completed",
        paymentStatus: { $ne: "Paid" },
      },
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
            note: "This booking was already paid. Contact support for a refund.",
            updatedAt: new Date(),
          },
        },
      );
      return { status: "Failed", transactionId: txn.transactionId };
    }

    const method = `${(session.payment_method_types?.[0] || "card").toUpperCase()} (Stripe)`;

    await transactions.updateOne(
      { _id: txn._id },
      {
        $set: {
          status: "Paid",
          paidAt: new Date(),
          paymentMethod: method,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : "",
          updatedAt: new Date(),
        },
      },
    );

    await Promise.all([
      notifyUser(updated.customerId, {
        title: "Payment successful",
        message: `Your payment for ${updated.snapshot.packageName} (${updated.bookingCode}) was received. Thank you!`,
        link: `/dashboard/customer/bookings/${updated._id}`,
      }),
      notifyUser(updated.managerId, {
        title: "Payment received",
        message: `${updated.customerName} paid ${updated.totalAmount.toLocaleString()} for ${updated.bookingCode}.`,
        link: "/dashboard/manager/payments",
      }),
    ]);

    return { status: "Paid", transactionId: txn.transactionId };
  }

  if (session.status === "expired") {
    await transactions.updateOne(
      { _id: txn._id, status: "Pending" },
      {
        $set: {
          status: "Failed",
          note: "Checkout session expired.",
          updatedAt: new Date(),
        },
      },
    );
    await bookings.updateOne(
      { _id: txn.bookingId, paymentStatus: { $ne: "Paid" } },
      { $set: { paymentStatus: "Failed", updatedAt: new Date() } },
    );
    return { status: "Failed", transactionId: txn.transactionId };
  }

  return { status: "Pending", transactionId: txn.transactionId };
}