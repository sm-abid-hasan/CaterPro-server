import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { findUserById } from "../utils/users.js";


let jwks = null;
const getJwks = () => {
  if (!jwks) jwks = createRemoteJWKSet(new URL(`${env.authUrl}/api/auth/jwks`));
  return jwks;
};

async function readUserFromRequest(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7);


  const { payload } = await jwtVerify(token, getJwks(), {
    issuer: env.authUrl,
    audience: env.authUrl,
  });


  const userId = payload.id || payload.sub;
  const user = userId ? await findUserById(userId) : null;
  if (!user) throw new ApiError(401, "User not found. Please log in again.");
  if (user.isActive === false) throw new ApiError(403, "Your account has been deactivated.");

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image || "",
    phone: user.phone || "",
    role: user.role || "customer",
  };
}


export async function authenticate(req, res, next) {
  try {
    const user = await readUserFromRequest(req);
    if (!user) throw new ApiError(401, "Please log in to continue.");
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(new ApiError(401, "Your session is invalid or expired. Please log in again."));
  }
}


export async function optionalAuth(req, res, next) {
  try {
    req.user = await readUserFromRequest(req);
  } catch {
    req.user = null;
  }
  next();
}


export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new ApiError(401, "Please log in to continue."));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission to do this."));
    }
    next();
  };
