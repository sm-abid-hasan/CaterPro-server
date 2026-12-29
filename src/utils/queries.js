// Packages that customers are allowed to see.
export const publicPackageFilter = {
  isDeleted: { $ne: true },
  visibility: "visible",
  isAvailable: true,
  managerActive: { $ne: false },
};

export const BOOKING_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

// The order a confirmed event moves through.
export const EVENT_FLOW = ["Confirmed", "Preparation", "In Progress", "Completed"];
