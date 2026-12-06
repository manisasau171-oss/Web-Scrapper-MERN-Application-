import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

try {
  if (!process.env.JWT_SECRET?.trim()) throw new Error("JWT_SECRET is required.");
  await connectDB();
  const port = Number(process.env.PORT || 5000);
  createApp().listen(port, "0.0.0.0", () => {
    console.log(`Web Scraper listening on port ${port}`);
  });
} catch (error) {
  console.error("Unable to start Web Scraper:", error.message);
  process.exitCode = 1;
}
