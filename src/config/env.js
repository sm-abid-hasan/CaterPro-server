// Corrected

// import "dotenv/config";

// const stripSlash = (url = "") => url.replace(/\/+$/, "");

// const authUrl = stripSlash(process.env.BETTER_AUTH_URL || "");

// export const env = {
//   isProd: process.env.NODE_ENV === "production",
//   port: Number(process.env.PORT) || 5000,
//   mongodbUri: process.env.MONGODB_URI,
//   dbName: process.env.MONGODB_DB || "caterpro",
//   // The client (Next.js) hosts Better Auth, so this is also the client URL.
//   authUrl,
//   clientUrl: authUrl,
//   corsOrigins: (process.env.CORS_ORIGINS || authUrl)
//     .split(",")
//     .map((o) => stripSlash(o.trim()))
//     .filter(Boolean),
//   stripeSecretKey: process.env.STRIPE_SECRET_KEY,
//   stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
//   currency: (process.env.PAYMENT_CURRENCY || "bdt").toLowerCase(),
//   geminiApiKey: process.env.GEMINI_API_KEY,
//   geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
// };

// export function checkEnv() {
//   const missing = [];
//   if (!env.mongodbUri) missing.push("MONGODB_URI");
//   if (!env.authUrl) missing.push("BETTER_AUTH_URL");
//   if (missing.length) {
//     throw new Error(`Missing environment variables: ${missing.join(", ")}`);
//   }
// }

// Test one
import "dotenv/config";

const stripSlash = (url = "") => url.replace(/\/+$/, "");

const authUrl = stripSlash(process.env.BETTER_AUTH_URL || "");
const serverUrl = stripSlash(process.env.SERVER_URL || "");

export const env = {
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI,
  dbName: process.env.MONGODB_DB || "caterpro",
  // The client (Next.js) hosts Better Auth, so this is also the client URL.
  authUrl,
  clientUrl: authUrl,
  serverUrl,
  corsOrigins: (process.env.CORS_ORIGINS || authUrl)
    .split(",")
    .map((o) => stripSlash(o.trim()))
    .filter(Boolean),
  sslStoreId: (process.env.SSLCOMMERZ_STORE_ID || "").trim(),
  sslStorePassword: (process.env.SSLCOMMERZ_STORE_PASSWORD || "").trim(),
  sslIsLive:
    String(process.env.SSLCOMMERZ_IS_LIVE || "").toLowerCase() === "true",
  currency: (process.env.PAYMENT_CURRENCY || "bdt").toUpperCase(),
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
};

export function checkEnv() {
  const missing = [];
  if (!env.mongodbUri) missing.push("MONGODB_URI");
  if (!env.authUrl) missing.push("BETTER_AUTH_URL");
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
}