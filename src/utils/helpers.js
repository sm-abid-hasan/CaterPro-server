import { ObjectId } from "mongodb";
import ApiError from "./ApiError.js";


export const str = (value, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function toObjectId(id, label = "id") {
  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return new ObjectId(id);
}

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function getPagination(query, { defaultLimit = 10, maxLimit = 50 } = {}) {
  const page = Math.max(parseInt(str(query.page, 10), 10) || 1, 1);
  let limit = parseInt(str(query.limit, 10), 10) || defaultLimit;
  limit = Math.min(Math.max(limit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export const paginated = (data, total, { page, limit }) => ({
  data,
  pagination: { total, page, limit, totalPages: Math.max(Math.ceil(total / limit), 1) },
});


export function userIdFilter(id) {
  const ids = [String(id)];
  if (ObjectId.isValid(String(id))) ids.push(new ObjectId(String(id)));
  return { _id: { $in: ids } };
}

export function isUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const makeCode = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
