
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


export const EVENT_FLOW = ["Confirmed", "Preparation", "In Progress", "Completed"];
