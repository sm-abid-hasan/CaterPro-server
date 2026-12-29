import { env } from "../config/env.js";

export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.status) {
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "This record already exists." });
  }
  console.error(err);
  res.status(500).json({
    message: env.isProd ? "Something went wrong on the server." : err.message,
  });
};
