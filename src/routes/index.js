// import { Router } from "express";
// import rateLimit from "express-rate-limit";
// import { authenticate, optionalAuth, requireRole } from "../middleware/auth.js";
// import * as categories from "../controllers/categories.controller.js";
// import * as packages from "../controllers/packages.controller.js";
// import * as bookings from "../controllers/bookings.controller.js";
// import * as payments from "../controllers/payments.controller.js";
// import * as users from "../controllers/users.controller.js";
// import * as stats from "../controllers/stats.controller.js";
// import * as reviews from "../controllers/reviews.controller.js";
// import * as notifications from "../controllers/notifications.controller.js";
// import * as contact from "../controllers/contact.controller.js";
// import * as ai from "../controllers/ai.controller.js";
// import * as applications from "../controllers/applications.controller.js";

// const router = Router();

// const customer = [authenticate, requireRole("customer")];
// const manager = [authenticate, requireRole("manager")];
// const admin = [authenticate, requireRole("admin")];
// const managerOrAdmin = [authenticate, requireRole("manager", "admin")];
// const anyUser = [authenticate];

// router.get("/health", (req, res) => res.json({ status: "ok" }));

// // ---------------- Categories
// router.get("/categories", categories.getCategories);
// router.post("/categories", ...admin, categories.createCategory);
// router.put("/categories/:id", ...admin, categories.updateCategory);
// router.delete("/categories/:id", ...admin, categories.deleteCategory);

// // ---------------- Packages (specific paths first, then /:id)
// router.get("/packages", packages.getPackages);
// router.get("/packages/featured", packages.getFeaturedPackages);
// router.get("/packages/mine", ...manager, packages.getMyPackages);
// router.get("/packages/admin/all", ...admin, packages.getAllPackagesAdmin);
// router.get("/packages/manage/:id", ...managerOrAdmin, packages.getPackageForEdit);
// router.post("/packages", ...manager, packages.createPackage);
// router.get("/packages/:id", packages.getPackageById);
// router.put("/packages/:id", ...managerOrAdmin, packages.updatePackage);
// router.delete("/packages/:id", ...managerOrAdmin, packages.deletePackage);
// router.patch("/packages/:id/visibility", ...admin, packages.setVisibility);

// // ---------------- Bookings
// router.post("/bookings", ...customer, bookings.createBooking);
// router.get("/bookings/my", ...customer, bookings.getMyBookings);
// router.get("/bookings/manager", ...manager, bookings.getManagerBookings);
// router.get("/bookings/admin", ...admin, bookings.getAllBookings);
// router.get("/bookings/:id", ...anyUser, bookings.getBookingById);
// router.patch("/bookings/:id/cancel", ...customer, bookings.cancelBooking);
// router.post("/bookings/:id/report", ...customer, bookings.reportIssue);
// router.patch("/bookings/:id/decision", ...manager, bookings.decideBooking);
// router.patch("/bookings/:id/progress", ...manager, bookings.updateProgress);
// router.patch("/bookings/:id/flag", ...admin, bookings.flagBooking);
// router.patch("/bookings/:id/admin-cancel", ...admin, bookings.adminCancelBooking);

// // ---------------- Payments (the Stripe webhook is mounted in app.js)
// router.post("/payments/checkout", ...customer, payments.createCheckout);
// router.post("/payments/verify", ...customer, payments.verifyPayment);
// router.get("/payments/my", ...customer, payments.getMyPayments);
// router.get("/payments/manager", ...manager, payments.getManagerPayments);
// router.get("/payments/admin", ...admin, payments.getAdminPayments);
// router.get("/payments/:id", ...anyUser, payments.getPaymentById);

// // ---------------- Admin: managers and users
// router.get("/admin/managers", ...admin, users.getManagers);
// router.post("/admin/managers", ...admin, users.addManager);
// router.get("/admin/managers/:id", ...admin, users.getManagerDetails);
// router.patch("/admin/managers/:id/status", ...admin, users.setManagerStatus);
// router.get("/admin/users", ...admin, users.getUsers);
// router.get("/admin/users/:id", ...admin, users.getUserDetails);
// router.patch("/admin/users/:id/role", ...admin, users.changeUserRole);

// // ---------------- Catering manager applications
// router.post("/manager-applications", ...customer, applications.applyAsManager);
// router.get("/manager-applications/mine", ...customer, applications.getMyApplication);
// router.get("/admin/applications", ...admin, applications.listApplications);
// router.patch("/admin/applications/:id/approve", ...admin, applications.approveApplication);
// router.patch("/admin/applications/:id/reject", ...admin, applications.rejectApplication);

// // ---------------- Manager business profile
// router.get("/profile/business", ...manager, users.getBusinessProfile);
// router.put("/profile/business", ...manager, users.updateBusinessProfile);

// // ---------------- Dashboard statistics (MongoDB aggregation)
// router.get("/stats/customer", ...customer, stats.customerStats);
// router.get("/stats/manager", ...manager, stats.managerStats);
// router.get("/stats/admin", ...admin, stats.adminStats);

// // ---------------- Reviews, notifications, contact
// router.get("/reviews/public", reviews.getPublicReviews);
// router.post("/reviews", ...customer, reviews.createReview);
// router.get("/notifications", ...anyUser, notifications.getNotifications);
// router.patch("/notifications/read-all", ...anyUser, notifications.markAllRead);
// router.patch("/notifications/:id/read", ...anyUser, notifications.markRead);
// router.post("/contact", rateLimit({ windowMs: 60_000, limit: 5 }), contact.sendMessage);

// // ---------------- AI assistant
// router.post("/ai/chat", rateLimit({ windowMs: 60_000, limit: 20, message: { message: "Too many messages. Please wait a minute." } }), optionalAuth, ai.chat);

// export default router;

//corrected

// import { Router } from "express";
// import rateLimit from "express-rate-limit";
// import { authenticate, optionalAuth, requireRole } from "../middleware/auth.js";
// import * as categories from "../controllers/categories.controller.js";
// import * as packages from "../controllers/packages.controller.js";
// import * as bookings from "../controllers/bookings.controller.js";
// import * as payments from "../controllers/payments.controller.js";
// import * as users from "../controllers/users.controller.js";
// import * as stats from "../controllers/stats.controller.js";
// import * as reviews from "../controllers/reviews.controller.js";
// import * as notifications from "../controllers/notifications.controller.js";
// import * as contact from "../controllers/contact.controller.js";
// import * as ai from "../controllers/ai.controller.js";
// import * as applications from "../controllers/applications.controller.js";

// const router = Router();

// const customer = [authenticate, requireRole("customer")];
// const manager = [authenticate, requireRole("manager")];
// const admin = [authenticate, requireRole("admin")];
// const managerOrAdmin = [authenticate, requireRole("manager", "admin")];
// const anyUser = [authenticate];

// router.get("/health", (req, res) => res.json({ status: "ok" }));

// // ---------------- Categories
// router.get("/categories", categories.getCategories);
// router.post("/categories", ...admin, categories.createCategory);
// router.put("/categories/:id", ...admin, categories.updateCategory);
// router.delete("/categories/:id", ...admin, categories.deleteCategory);

// // ---------------- Packages (specific paths first, then /:id)
// router.get("/packages", packages.getPackages);
// router.get("/packages/featured", packages.getFeaturedPackages);
// router.get("/packages/mine", ...manager, packages.getMyPackages);
// router.get("/packages/admin/all", ...admin, packages.getAllPackagesAdmin);
// router.get(
//   "/packages/manage/:id",
//   ...managerOrAdmin,
//   packages.getPackageForEdit,
// );
// router.post("/packages", ...manager, packages.createPackage);
// router.get("/packages/:id", packages.getPackageById);
// router.put("/packages/:id", ...managerOrAdmin, packages.updatePackage);
// router.delete("/packages/:id", ...managerOrAdmin, packages.deletePackage);
// router.patch("/packages/:id/visibility", ...admin, packages.setVisibility);

// // ---------------- Bookings
// router.post("/bookings", ...customer, bookings.createBooking);
// router.get("/bookings/my", ...customer, bookings.getMyBookings);
// router.get("/bookings/manager", ...manager, bookings.getManagerBookings);
// router.get("/bookings/admin", ...admin, bookings.getAllBookings);
// router.get("/bookings/:id", ...anyUser, bookings.getBookingById);
// router.patch("/bookings/:id/cancel", ...customer, bookings.cancelBooking);
// router.post("/bookings/:id/report", ...customer, bookings.reportIssue);
// router.patch("/bookings/:id/decision", ...manager, bookings.decideBooking);
// router.patch("/bookings/:id/progress", ...manager, bookings.updateProgress);
// router.patch("/bookings/:id/flag", ...admin, bookings.flagBooking);
// router.patch(
//   "/bookings/:id/admin-cancel",
//   ...admin,
//   bookings.adminCancelBooking,
// );

// // ---------------- Payments (the Stripe webhook is mounted in app.js)
// router.post("/payments/checkout", ...customer, payments.createCheckout);
// router.post("/payments/verify", ...customer, payments.verifyPayment);
// router.get("/payments/my", ...customer, payments.getMyPayments);
// router.get("/payments/manager", ...manager, payments.getManagerPayments);
// router.get("/payments/admin", ...admin, payments.getAdminPayments);
// router.get("/payments/:id", ...anyUser, payments.getPaymentById);

// // ---------------- Admin: managers and users
// router.get("/admin/managers", ...admin, users.getManagers);
// router.post("/admin/managers", ...admin, users.addManager);
// router.get("/admin/managers/:id", ...admin, users.getManagerDetails);
// router.patch("/admin/managers/:id/status", ...admin, users.setManagerStatus);
// router.get("/admin/users", ...admin, users.getUsers);
// router.get("/admin/users/:id", ...admin, users.getUserDetails);
// router.patch("/admin/users/:id/role", ...admin, users.changeUserRole);

// // ---------------- Catering manager applications
// router.post("/manager-applications", ...customer, applications.applyAsManager);
// router.get(
//   "/manager-applications/mine",
//   ...customer,
//   applications.getMyApplication,
// );
// router.get("/admin/applications", ...admin, applications.listApplications);
// router.patch(
//   "/admin/applications/:id/approve",
//   ...admin,
//   applications.approveApplication,
// );
// router.patch(
//   "/admin/applications/:id/reject",
//   ...admin,
//   applications.rejectApplication,
// );

// // ---------------- Manager business profile
// router.get("/profile/business", ...manager, users.getBusinessProfile);
// router.put("/profile/business", ...manager, users.updateBusinessProfile);

// // ---------------- Dashboard statistics (MongoDB aggregation)
// router.get("/stats/customer", ...customer, stats.customerStats);
// router.get("/stats/manager", ...manager, stats.managerStats);
// router.get("/stats/admin", ...admin, stats.adminStats);

// // ---------------- Reviews, notifications, contact
// //corrected
// // router.get("/reviews/public", reviews.getPublicReviews);
// // router.post("/reviews", ...customer, reviews.createReview);
// // router.get("/notifications", ...anyUser, notifications.getNotifications);
// // router.patch("/notifications/read-all", ...anyUser, notifications.markAllRead);
// // router.patch("/notifications/:id/read", ...anyUser, notifications.markRead);
// // router.post(
// //   "/contact",
// //   rateLimit({ windowMs: 60_000, limit: 5 }),
// //   contact.sendMessage,
// // );
// // router.get("/admin/messages", ...admin, contact.listMessages);
// // router.patch("/admin/messages/:id/read", ...admin, contact.setMessageRead);
// // router.delete("/admin/messages/:id", ...admin, contact.deleteMessage);

// //for test
// //work properly
// // ---------------- Reviews, notifications, contact
// router.get("/reviews/public", reviews.getPublicReviews);
// router.post("/reviews", ...customer, reviews.createReview);
// router.get("/notifications", ...anyUser, notifications.getNotifications);
// router.patch("/notifications/read-all", ...anyUser, notifications.markAllRead);
// router.patch("/notifications/:id/read", ...anyUser, notifications.markRead);
// router.post(
//   "/contact",
//   rateLimit({ windowMs: 60_000, limit: 5 }),
//   optionalAuth,
//   contact.sendMessage,
// );
// router.get("/messages/my", ...anyUser, contact.getMyMessages);
// router.get("/admin/messages", ...admin, contact.listMessages);
// router.post("/admin/messages/:id/reply", ...admin, contact.replyToMessage);
// router.patch("/admin/messages/:id/read", ...admin, contact.setMessageRead);
// router.delete("/admin/messages/:id", ...admin, contact.deleteMessage);

// // ---------------- AI assistant
// router.post(
//   "/ai/chat",
//   rateLimit({
//     windowMs: 60_000,
//     limit: 20,
//     message: { message: "Too many messages. Please wait a minute." },
//   }),
//   optionalAuth,
//   ai.chat,
// );

// export default router;

// //for test

// import { Router } from "express";
// import rateLimit from "express-rate-limit";
// import { authenticate, optionalAuth, requireRole } from "../middleware/auth.js";
// import * as categories from "../controllers/categories.controller.js";
// import * as packages from "../controllers/packages.controller.js";
// import * as bookings from "../controllers/bookings.controller.js";
// import * as payments from "../controllers/payments.controller.js";
// import * as users from "../controllers/users.controller.js";
// import * as stats from "../controllers/stats.controller.js";
// import * as reviews from "../controllers/reviews.controller.js";
// import * as notifications from "../controllers/notifications.controller.js";
// import * as contact from "../controllers/contact.controller.js";
// import * as ai from "../controllers/ai.controller.js";
// import * as applications from "../controllers/applications.controller.js";

// const router = Router();

// const customer = [authenticate, requireRole("customer")];
// const manager = [authenticate, requireRole("manager")];
// const admin = [authenticate, requireRole("admin")];
// const managerOrAdmin = [authenticate, requireRole("manager", "admin")];
// const anyUser = [authenticate];

// router.get("/health", (req, res) => res.json({ status: "ok" }));

// // ---------------- Categories
// router.get("/categories", categories.getCategories);
// router.post("/categories", ...admin, categories.createCategory);
// router.put("/categories/:id", ...admin, categories.updateCategory);
// router.delete("/categories/:id", ...admin, categories.deleteCategory);

// // ---------------- Packages (specific paths first, then /:id)
// router.get("/packages", packages.getPackages);
// router.get("/packages/featured", packages.getFeaturedPackages);
// router.get("/packages/mine", ...manager, packages.getMyPackages);
// router.get("/packages/admin/all", ...admin, packages.getAllPackagesAdmin);
// router.get(
//   "/packages/manage/:id",
//   ...managerOrAdmin,
//   packages.getPackageForEdit,
// );
// router.post("/packages", ...manager, packages.createPackage);
// router.get("/packages/:id", packages.getPackageById);
// router.put("/packages/:id", ...managerOrAdmin, packages.updatePackage);
// router.delete("/packages/:id", ...managerOrAdmin, packages.deletePackage);
// router.patch("/packages/:id/visibility", ...admin, packages.setVisibility);

// // ---------------- Bookings
// router.post("/bookings", ...customer, bookings.createBooking);
// router.get("/bookings/my", ...customer, bookings.getMyBookings);
// router.get("/bookings/manager", ...manager, bookings.getManagerBookings);
// router.get("/bookings/admin", ...admin, bookings.getAllBookings);
// router.get("/bookings/:id", ...anyUser, bookings.getBookingById);
// router.patch("/bookings/:id/cancel", ...customer, bookings.cancelBooking);
// router.post("/bookings/:id/report", ...customer, bookings.reportIssue);
// router.patch("/bookings/:id/decision", ...manager, bookings.decideBooking);
// router.patch("/bookings/:id/progress", ...manager, bookings.updateProgress);
// router.patch("/bookings/:id/flag", ...admin, bookings.flagBooking);
// router.patch(
//   "/bookings/:id/admin-cancel",
//   ...admin,
//   bookings.adminCancelBooking,
// );

// // // ---------------- Payments (the Stripe webhook is mounted in app.js)
// // router.post("/payments/checkout", ...customer, payments.createCheckout);
// // router.post("/payments/verify", ...customer, payments.verifyPayment);
// // router.get("/payments/my", ...customer, payments.getMyPayments);
// // router.get("/payments/manager", ...manager, payments.getManagerPayments);
// // router.get("/payments/admin", ...admin, payments.getAdminPayments);
// // router.get("/payments/:id", ...anyUser, payments.getPaymentById);

// // ---------------- Payments (SSLCommerz)
// router.post("/payments/checkout", ...customer, payments.createCheckout);
// router.post("/payments/sslcommerz/success", payments.sslSuccess);
// router.post("/payments/sslcommerz/fail", payments.sslFail);
// router.post("/payments/sslcommerz/cancel", payments.sslCancel);
// router.post("/payments/sslcommerz/ipn", payments.sslIpn);
// router.post("/payments/verify", ...customer, payments.verifyPayment);
// router.get("/payments/my", ...customer, payments.getMyPayments);
// router.get("/payments/manager", ...manager, payments.getManagerPayments);
// router.get("/payments/admin", ...admin, payments.getAdminPayments);
// router.get("/payments/:id", ...anyUser, payments.getPaymentById);

// // ---------------- Admin: managers and users
// router.get("/admin/managers", ...admin, users.getManagers);
// router.post("/admin/managers", ...admin, users.addManager);
// router.get("/admin/managers/:id", ...admin, users.getManagerDetails);
// router.patch("/admin/managers/:id/status", ...admin, users.setManagerStatus);
// router.get("/admin/users", ...admin, users.getUsers);
// router.get("/admin/users/:id", ...admin, users.getUserDetails);
// router.patch("/admin/users/:id/role", ...admin, users.changeUserRole);

// // ---------------- Catering manager applications
// router.post("/manager-applications", ...customer, applications.applyAsManager);
// router.get(
//   "/manager-applications/mine",
//   ...customer,
//   applications.getMyApplication,
// );
// router.get("/admin/applications", ...admin, applications.listApplications);
// router.patch(
//   "/admin/applications/:id/approve",
//   ...admin,
//   applications.approveApplication,
// );
// router.patch(
//   "/admin/applications/:id/reject",
//   ...admin,
//   applications.rejectApplication,
// );

// // ---------------- Manager business profile
// router.get("/profile/business", ...manager, users.getBusinessProfile);
// router.put("/profile/business", ...manager, users.updateBusinessProfile);

// // ---------------- Dashboard statistics (MongoDB aggregation)
// router.get("/stats/customer", ...customer, stats.customerStats);
// router.get("/stats/manager", ...manager, stats.managerStats);
// router.get("/stats/admin", ...admin, stats.adminStats);

// // ---------------- Reviews, notifications, contact
// router.get("/reviews/public", reviews.getPublicReviews);
// router.post("/reviews", ...customer, reviews.createReview);
// router.get("/notifications", ...anyUser, notifications.getNotifications);
// router.patch("/notifications/read-all", ...anyUser, notifications.markAllRead);
// router.patch("/notifications/:id/read", ...anyUser, notifications.markRead);
// router.post(
//   "/contact",
//   rateLimit({ windowMs: 60_000, limit: 5 }),
//   optionalAuth,
//   contact.sendMessage,
// );
// router.get("/messages/my", ...anyUser, contact.getMyMessages);
// router.post("/messages/:id/reply", ...anyUser, contact.replyAsCustomer);
// router.get("/admin/messages", ...admin, contact.listMessages);
// router.post("/admin/messages/:id/reply", ...admin, contact.replyToMessage);
// router.patch("/admin/messages/:id/read", ...admin, contact.setMessageRead);
// router.delete("/admin/messages/:id", ...admin, contact.deleteMessage);

// // ---------------- AI assistant
// router.post(
//   "/ai/chat",
//   rateLimit({
//     windowMs: 60_000,
//     limit: 20,
//     message: { message: "Too many messages. Please wait a minute." },
//   }),
//   optionalAuth,
//   ai.chat,
// );

// export default router;

import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, optionalAuth, requireRole } from "../middleware/auth.js";
import * as categories from "../controllers/categories.controller.js";
import * as packages from "../controllers/packages.controller.js";
import * as bookings from "../controllers/bookings.controller.js";
import * as payments from "../controllers/payments.controller.js";
import * as users from "../controllers/users.controller.js";
import * as stats from "../controllers/stats.controller.js";
import * as reviews from "../controllers/reviews.controller.js";
import * as notifications from "../controllers/notifications.controller.js";
import * as contact from "../controllers/contact.controller.js";
import * as ai from "../controllers/ai.controller.js";
import * as applications from "../controllers/applications.controller.js";

const router = Router();

const customer = [authenticate, requireRole("customer")];
const manager = [authenticate, requireRole("manager")];
const admin = [authenticate, requireRole("admin")];
const managerOrAdmin = [authenticate, requireRole("manager", "admin")];
const anyUser = [authenticate];

router.get("/health", (req, res) => res.json({ status: "ok" }));

// ---------------- Categories
router.get("/categories", categories.getCategories);
router.post("/categories", ...admin, categories.createCategory);
router.put("/categories/:id", ...admin, categories.updateCategory);
router.delete("/categories/:id", ...admin, categories.deleteCategory);

// ---------------- Packages (specific paths first, then /:id)
router.get("/packages", packages.getPackages);
router.get("/packages/featured", packages.getFeaturedPackages);
router.get("/packages/mine", ...manager, packages.getMyPackages);
router.get("/packages/admin/all", ...admin, packages.getAllPackagesAdmin);
router.get(
  "/packages/manage/:id",
  ...managerOrAdmin,
  packages.getPackageForEdit,
);
router.post("/packages", ...manager, packages.createPackage);
router.get("/packages/:id", packages.getPackageById);
router.put("/packages/:id", ...managerOrAdmin, packages.updatePackage);
router.delete("/packages/:id", ...managerOrAdmin, packages.deletePackage);
router.patch("/packages/:id/visibility", ...admin, packages.setVisibility);

// ---------------- Bookings
router.post("/bookings", ...customer, bookings.createBooking);
router.get("/bookings/my", ...customer, bookings.getMyBookings);
router.get("/bookings/manager", ...manager, bookings.getManagerBookings);
router.get("/bookings/admin", ...admin, bookings.getAllBookings);
router.get("/bookings/:id", ...anyUser, bookings.getBookingById);
router.patch("/bookings/:id/cancel", ...customer, bookings.cancelBooking);
router.post("/bookings/:id/report", ...customer, bookings.reportIssue);
router.patch("/bookings/:id/decision", ...manager, bookings.decideBooking);
router.patch("/bookings/:id/progress", ...manager, bookings.updateProgress);
router.patch("/bookings/:id/flag", ...admin, bookings.flagBooking);
router.patch(
  "/bookings/:id/admin-cancel",
  ...admin,
  bookings.adminCancelBooking,
);

// ---------------- Payments (SSLCommerz)
router.post("/payments/checkout", ...customer, payments.createCheckout);
router.post("/payments/sslcommerz/success", payments.sslSuccess);
router.post("/payments/sslcommerz/fail", payments.sslFail);
router.post("/payments/sslcommerz/cancel", payments.sslCancel);
router.post("/payments/sslcommerz/ipn", payments.sslIpn);
router.post("/payments/verify", ...customer, payments.verifyPayment);
router.get("/payments/my", ...customer, payments.getMyPayments);
router.get("/payments/manager", ...manager, payments.getManagerPayments);
router.get("/payments/admin", ...admin, payments.getAdminPayments);
router.get("/payments/:id", ...anyUser, payments.getPaymentById);

// ---------------- Admin: managers and users
router.get("/admin/managers", ...admin, users.getManagers);
router.post("/admin/managers", ...admin, users.addManager);
router.get("/admin/managers/:id", ...admin, users.getManagerDetails);
router.patch("/admin/managers/:id/status", ...admin, users.setManagerStatus);
router.get("/admin/users", ...admin, users.getUsers);
router.get("/admin/users/:id", ...admin, users.getUserDetails);
router.patch("/admin/users/:id/role", ...admin, users.changeUserRole);

// ---------------- Catering manager applications
router.post("/manager-applications", ...customer, applications.applyAsManager);
router.get(
  "/manager-applications/mine",
  ...customer,
  applications.getMyApplication,
);
router.get("/admin/applications", ...admin, applications.listApplications);
router.patch(
  "/admin/applications/:id/approve",
  ...admin,
  applications.approveApplication,
);
router.patch(
  "/admin/applications/:id/reject",
  ...admin,
  applications.rejectApplication,
);

// ---------------- Manager business profile
router.get("/profile/business", ...manager, users.getBusinessProfile);
router.put("/profile/business", ...manager, users.updateBusinessProfile);

// ---------------- Dashboard statistics (MongoDB aggregation)
router.get("/stats/customer", ...customer, stats.customerStats);
router.get("/stats/manager", ...manager, stats.managerStats);
router.get("/stats/admin", ...admin, stats.adminStats);

// ---------------- Reviews, notifications, contact
router.get("/reviews/public", reviews.getPublicReviews);
router.post("/reviews", ...customer, reviews.createReview);
router.get("/notifications", ...anyUser, notifications.getNotifications);
router.patch("/notifications/read-all", ...anyUser, notifications.markAllRead);
router.patch("/notifications/:id/read", ...anyUser, notifications.markRead);
router.post(
  "/contact",
  rateLimit({ windowMs: 60_000, limit: 5 }),
  optionalAuth,
  contact.sendMessage,
);
router.get("/messages/my", ...anyUser, contact.getMyMessages);
router.post("/messages/:id/reply", ...anyUser, contact.replyAsCustomer);
router.get("/admin/messages", ...admin, contact.listMessages);
router.post("/admin/messages/:id/reply", ...admin, contact.replyToMessage);
router.patch("/admin/messages/:id/read", ...admin, contact.setMessageRead);
router.delete("/admin/messages/:id", ...admin, contact.deleteMessage);

// ---------------- AI assistant
router.post(
  "/ai/chat",
  rateLimit({
    windowMs: 60_000,
    limit: 20,
    message: { message: "Too many messages. Please wait a minute." },
  }),
  optionalAuth,
  ai.chat,
);

export default router;