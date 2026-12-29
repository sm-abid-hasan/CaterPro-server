import { col } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

// ---- Reusable MongoDB aggregation pipelines -------------------------------

// Revenue per month for the last 6 months (months without revenue show 0).
async function monthlyRevenue(match = {}) {
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const rows = await col("bookings")
    .aggregate([
      { $match: { ...match, paymentStatus: "Paid", paidAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } }, revenue: { $sum: "$totalAmount" }, bookings: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ])
    .toArray();
  const map = new Map(rows.map((r) => [r._id, r]));

  const result = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    result.push({
      month: d.toLocaleString("en-US", { month: "short" }),
      key,
      revenue: map.get(key)?.revenue || 0,
      bookings: map.get(key)?.bookings || 0,
    });
  }
  return result;
}

const statusDistribution = async (match = {}) =>
  (await col("bookings").aggregate([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]).toArray()).map((s) => ({
    status: s._id,
    count: s.count,
  }));

const popularPackages = async (match = {}, limit = 5) =>
  (
    await col("bookings")
      .aggregate([
        { $match: { ...match, status: { $nin: ["Rejected", "Cancelled"] } } },
        { $group: { _id: "$packageId", name: { $first: "$snapshot.packageName" }, bookings: { $sum: 1 }, guests: { $sum: "$guestCount" } } },
        { $sort: { bookings: -1, guests: -1 } },
        { $limit: limit },
      ])
      .toArray()
  ).map((p) => ({ packageId: p._id, name: p.name, bookings: p.bookings, guests: p.guests }));

const awaitingPayment = (match = {}, limit = 5) =>
  col("bookings")
    .aggregate([
      { $match: { ...match, status: "Completed", paymentStatus: { $ne: "Paid" } } },
      { $sort: { completedAt: -1 } },
      { $limit: limit },
      { $project: { bookingCode: 1, customerName: 1, totalAmount: 1, completedAt: 1, "snapshot.packageName": 1 } },
    ])
    .toArray();

const sumGroup = async (match) => {
  const rows = await col("bookings")
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
          confirmed: { $sum: { $cond: [{ $in: ["$status", ["Confirmed", "Preparation", "In Progress"]] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
          paidAmount: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$totalAmount", 0] } },
          awaitingCount: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "Completed"] }, { $ne: ["$paymentStatus", "Paid"] }] }, 1, 0] } },
          awaitingAmount: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "Completed"] }, { $ne: ["$paymentStatus", "Paid"] }] }, "$totalAmount", 0] } },
        },
      },
    ])
    .toArray();
  return rows[0] || { total: 0, pending: 0, confirmed: 0, completed: 0, paidAmount: 0, awaitingCount: 0, awaitingAmount: 0 };
};

// ---- Customer --------------------------------------------------------------
// GET /api/stats/customer
export const customerStats = asyncHandler(async (req, res) => {
  const match = { customerId: req.user.id };
  const [totals, statuses, recent] = await Promise.all([
    sumGroup(match),
    statusDistribution(match),
    col("bookings").find(match).sort({ createdAt: -1 }).limit(5).toArray(),
  ]);
  res.json({
    totalBookings: totals.total,
    pendingRequests: totals.pending,
    confirmedBookings: totals.confirmed,
    completedEvents: totals.completed,
    totalPaid: totals.paidAmount,
    awaitingPayment: totals.awaitingCount,
    statusDistribution: statuses,
    recentBookings: recent,
  });
});

// ---- Manager ---------------------------------------------------------------
// GET /api/stats/manager
export const managerStats = asyncHandler(async (req, res) => {
  const match = { managerId: req.user.id };
  const [totals, packages, statuses, monthly, popular, awaiting, txn] = await Promise.all([
    sumGroup(match),
    col("packages").countDocuments({ managerId: req.user.id, isDeleted: { $ne: true } }),
    statusDistribution(match),
    monthlyRevenue(match),
    popularPackages(match),
    awaitingPayment(match),
    col("transactions").aggregate([{ $match: { managerId: req.user.id, status: "Paid" } }, { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }]).toArray(),
  ]);
  res.json({
    totalPackages: packages,
    totalBookingRequests: totals.total,
    confirmedBookings: totals.confirmed,
    completedEvents: totals.completed,
    totalRevenue: totals.paidAmount,
    awaitingPaymentCount: totals.awaitingCount,
    awaitingPaymentAmount: totals.awaitingAmount,
    revenueReceived: txn[0]?.total || 0,
    successfulTransactions: txn[0]?.count || 0,
    statusDistribution: statuses,
    monthlyRevenue: monthly,
    popularPackages: popular,
    awaitingPayment: awaiting,
  });
});

// ---- Admin -----------------------------------------------------------------
// GET /api/stats/admin
export const adminStats = asyncHandler(async (req, res) => {
  const [customers, managers, packages, totals, statuses, monthly, popular, awaiting, perManager, pendingApplications] = await Promise.all([
    col("user").countDocuments({ $or: [{ role: "customer" }, { role: { $exists: false } }] }),
    col("user").countDocuments({ role: "manager" }),
    col("packages").countDocuments({ isDeleted: { $ne: true } }),
    sumGroup({}),
    statusDistribution(),
    monthlyRevenue(),
    popularPackages({}, 5),
    awaitingPayment({}, 6),
    col("bookings")
      .aggregate([
        { $group: { _id: "$managerId", businessName: { $first: "$snapshot.businessName" }, bookings: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$totalAmount", 0] } } } },
        { $sort: { bookings: -1 } },
        { $limit: 8 },
      ])
      .toArray(),
    col("managerApplications").countDocuments({ status: "pending" }),
  ]);

  res.json({
    totalCustomers: customers,
    totalManagers: managers,
    pendingApplications,
    totalPackages: packages,
    totalBookings: totals.total,
    completedEvents: totals.completed,
    totalRevenue: totals.paidAmount,
    awaitingPaymentCount: totals.awaitingCount,
    awaitingPaymentAmount: totals.awaitingAmount,
    statusDistribution: statuses,
    monthlyRevenue: monthly,
    popularPackages: popular,
    awaitingPayment: awaiting,
    bookingsPerManager: perManager.map((m) => ({ managerId: m._id, name: m.businessName, bookings: m.bookings, revenue: m.revenue })),
  });
});
