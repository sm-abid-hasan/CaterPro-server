// import express from "express";
// import cors from "cors";
// import { env } from "./config/env.js";
// import { initDb } from "./config/db.js";
// import routes from "./routes/index.js";
// import { webhook } from "./controllers/payments.controller.js";
// import { errorHandler, notFound } from "./middleware/errorHandler.js";

// const app = express();
// app.set("trust proxy", 1);

// app.use(
//   cors({
//     origin: (origin, callback) => {
//       // Allow tools without an origin (Postman) and our own client(s).
//       if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
//       return callback(null, false);
//     },
//     methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   })
// );

// app.get("/", (req, res) => res.json({ message: "CaterPro API is running" }));

// // Make sure MongoDB is connected before any /api route runs.
// app.use("/api", async (req, res, next) => {
//   try {
//     await initDb();
//     next();
//   } catch (error) {
//     console.error("Database connection failed:", error.message);
//     next(Object.assign(new Error("Database connection failed."), { status: 503 }));
//   }
// });

// // Stripe needs the RAW body to verify the webhook signature, so this comes BEFORE express.json().
// app.post("/api/payments/webhook", express.raw({ type: "application/json" }), webhook);

// app.use(express.json({ limit: "1mb" }));
// app.use("/api", routes);

// app.use(notFound);
// app.use(errorHandler);

// export default app;

// test one

// import express from "express";
// import cors from "cors";
// import { env } from "./config/env.js";
// import { initDb } from "./config/db.js";
// import routes from "./routes/index.js";
// import { webhook } from "./controllers/payments.controller.js";
// import { errorHandler, notFound } from "./middleware/errorHandler.js";

// const app = express();
// app.set("trust proxy", 1);

// const allowedOrigins = [
//   "http://localhost:3000",
//   "https://caterpro-client-virid.vercel.app",
//   ...(Array.isArray(env.corsOrigins) ? env.corsOrigins : []),
// ];

// app.use(
//   cors({
//     origin: (origin, callback) => {
//       // Allow tools without an origin (Postman/curl) and our own client(s).
//       if (!origin || allowedOrigins.includes(origin)) {
//         return callback(null, true);
//       }
//       return callback(null, false);
//     },
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   }),
// );

// app.get("/", (req, res) => res.json({ message: "CaterPro API is running" }));

// // Make sure MongoDB is connected before any /api route runs.
// app.use("/api", async (req, res, next) => {
//   try {
//     await initDb();
//     next();
//   } catch (error) {
//     console.error("Database connection failed:", error.message);
//     next(
//       Object.assign(new Error("Database connection failed."), { status: 503 }),
//     );
//   }
// });

// // Stripe needs the RAW body to verify the webhook signature, so this comes BEFORE express.json().
// app.post(
//   "/api/payments/webhook",
//   express.raw({ type: "application/json" }),
//   webhook,
// );

// app.use(express.json({ limit: "1mb" }));
// app.use("/api", routes);

// app.use(notFound);
// app.use(errorHandler);

// export default app;

// Another
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { initDb } from "./config/db.js";
import routes from "./routes/index.js";
import { webhook } from "./controllers/payments.controller.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = [
  "http://localhost:3000",
  "https://caterpro-client-virid.vercel.app",
  ...(Array.isArray(env.corsOrigins) ? env.corsOrigins : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.get("/", (req, res) => res.json({ message: "CaterPro API is running" }));

// Make sure MongoDB is connected before any /api route runs.
app.use("/api", async (req, res, next) => {
  try {
    await initDb();
    next();
  } catch (error) {
    console.error("Database connection failed:", error.message);
    next(
      Object.assign(new Error("Database connection failed."), { status: 503 }),
    );
  }
});

// Stripe needs the RAW body to verify the webhook signature, so this comes BEFORE express.json().
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  webhook,
);

app.use(express.json({ limit: "1mb" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;