import "dotenv/config";
import dns from "node:dns";
import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import multer from "multer";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import pantryRoutes from "./routes/pantry.js";
import recipeRoutes from "./routes/recipes.js";

const mongoDnsServers = process.env.MONGO_DNS_SERVERS
  ?.split(",")
  .map((server) => server.trim())
  .filter(Boolean);

if (mongoDnsServers?.length) {
  dns.setServers(mongoDnsServers);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET missing or too short. Run `npm run setup` or edit server/.env");
  process.exit(1);
}

const app = express();

app.use(helmet());                                          // secure headers
app.use(cors({ origin: process.env.CLIENT_URL }));          // only your frontend
app.use(express.json({ limit: "10kb" }));                   // stop huge bodies

// General limit: 100 requests / 15 min per IP
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
// Stricter on login/register to slow brute force
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));

app.get("/", (req, res) =>
  res.json({ message: "Recipe API is running", health: "/api/health" }),
);
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/recipes", recipeRoutes);

// Never leak error details to the client
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: "Image too large (max 5MB)" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`API running on http://localhost:${port}`));
  })
  .catch((e) => {
    console.error("Could not connect to MongoDB. Is it running / is MONGO_URI correct?\n", e.message);
    process.exit(1);
  });