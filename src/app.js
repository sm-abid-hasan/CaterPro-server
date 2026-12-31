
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