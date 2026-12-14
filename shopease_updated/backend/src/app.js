import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import auth from "./routes/auth.js";
import products from "./routes/products.js";
import orders from "./routes/orders.js";
import userData from "./routes/userData.js";
import coupons from "./routes/coupons.js";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", database: "check /api/health/db" })
);
app.get("/api/health/db", (req, res) => {
  const ready = req.app.locals.mongooseReadyState === 1;
  res
    .status(ready ? 200 : 503)
    .json({ status: ready ? "ok" : "unavailable", database: ready ? "connected" : "disconnected" });
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Try again later." },
});

app.use("/api", apiLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/login", authLimiter);

app.use("/api/auth", auth);
app.use("/api/products", products);
app.use("/api/orders", orders);
app.use("/api/user", userData);
app.use("/api/coupons", coupons);

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 11000) return res.status(409).json({ message: "Duplicate value" });
  if (err.name === "ValidationError")
    return res.status(400).json({ message: "Database validation failed" });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid resource ID" });
  res.status(err.status || 500).json({ message: err.status ? err.message : "Internal server error" });
});

export default app;
