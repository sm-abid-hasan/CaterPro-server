import ApiError from "../utils/ApiError.js";
import { str } from "../utils/helpers.js";

export const EVENT_TYPES = [
  "Wedding",
  "Corporate Event",
  "Birthday Party",
  "Outdoor Event",
  "Family Gathering",
  "Other",
];

export function validateBookingInput(body, pkg) {
  const errors = [];

  const eventType = str(body.eventType, 40);
  const eventDate = str(body.eventDate, 10);
  const eventLocation = str(body.eventLocation, 200);
  const contactPhone = str(body.contactPhone, 25);
  const specialInstructions = str(body.specialInstructions, 1000);
  const guestCount = Number(body.guestCount);

  if (!EVENT_TYPES.includes(eventType)) errors.push("Please choose a valid event type.");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || Number.isNaN(new Date(eventDate).getTime())) {
    errors.push("Please choose a valid event date.");
  } else {
    const today = new Date().toISOString().slice(0, 10);
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 2);
    if (eventDate <= today) errors.push("The event date must be in the future.");
    else if (eventDate > maxDate.toISOString().slice(0, 10)) errors.push("The event date is too far in the future.");
  }

  if (eventLocation.length < 5) errors.push("Please enter the full event location.");
  if (!/^[+\d][\d\s-]{6,19}$/.test(contactPhone)) errors.push("Please enter a valid contact phone number.");

  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10000) {
    errors.push("Guest count must be a whole number.");
  } else if (guestCount < pkg.minGuests) {
    errors.push(`This package needs at least ${pkg.minGuests} guests.`);
  }

  if (errors.length) throw new ApiError(400, errors[0], errors);

  return { eventType, eventDate, eventLocation, contactPhone, specialInstructions, guestCount };
}
