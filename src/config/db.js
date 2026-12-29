import { MongoClient } from "mongodb";
import { env, checkEnv } from "./env.js";

let dbPromise = null;

async function createIndexes(db) {
  try {
    await Promise.all([
      db.collection("transactions").createIndex({ transactionId: 1 }, { unique: true }),
      db.collection("transactions").createIndex({ stripeSessionId: 1 }),
      db.collection("reviews").createIndex({ bookingId: 1 }, { unique: true }),
      db.collection("bookings").createIndex({ customerId: 1, createdAt: -1 }),
      db.collection("bookings").createIndex({ managerId: 1, createdAt: -1 }),
      db.collection("packages").createIndex({ managerId: 1 }),
      db.collection("packages").createIndex({ category: 1 }),
      db.collection("notifications").createIndex({ userId: 1, createdAt: -1 }),
    ]);
  } catch (error) {
    console.warn("Could not create some indexes:", error.message);
  }
}

// Connects once and re-uses the same connection (important for serverless).
export function connectDB() {
  if (!dbPromise) {
    checkEnv();
    dbPromise = (async () => {
      const client = new MongoClient(env.mongodbUri);
      await client.connect();
      const db = client.db(env.dbName);
      await createIndexes(db);
      console.log("MongoDB connected");
      return db;
    })().catch((error) => {
      dbPromise = null; // allow retry on next request
      throw error;
    });
  }
  return dbPromise;
}

let currentDb = null;
export async function initDb() {
  currentDb = await connectDB();
  return currentDb;
}

// Shortcut: col("bookings") returns the bookings collection.
export function col(name) {
  if (!currentDb) throw new Error("Database is not connected yet");
  return currentDb.collection(name);
}
