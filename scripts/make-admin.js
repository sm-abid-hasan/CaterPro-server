// Usage:  npm run make-admin -- someone@example.com
// First register that user on the website, then run this to make them an admin.
import "dotenv/config";
import { MongoClient } from "mongodb";

const email = (process.argv[2] || process.env.ADMIN_EMAIL || "").toLowerCase();
if (!email) {
  console.error("Please give an email:  npm run make-admin -- you@example.com");
  process.exit(1);
}

const client = new MongoClient(process.env.MONGODB_URI);
try {
  await client.connect();
  const users = client.db(process.env.MONGODB_DB || "caterpro").collection("user");
  const result = await users.updateOne({ email }, { $set: { role: "admin", isActive: true } });
  if (!result.matchedCount) console.error(`No user found with email ${email}. Register on the website first.`);
  else console.log(`${email} is now an admin.`);
} finally {
  await client.close();
}
