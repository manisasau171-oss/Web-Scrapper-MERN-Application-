import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/authRoutes.js";
import scraperRoutes from "./routes/scraperRoutes.js";

const frontend = fileURLToPath(new URL("../dist/", import.meta.url));

export function createApp() {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: { directives: { styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"], fontSrc: ["'self'", "https://fonts.gstatic.com"] } } }));
  if (process.env.CLIENT_ORIGIN) {
    app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
  }
  app.use(express.json({ limit: "16kb" }));

  const renderBackend = process.env.RENDER === "true";
  app.get(renderBackend ? ["/", "/api/health"] : "/api/health", async (_req, res) => {
    try {
      await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 });
      res.json({ success: true, message: "API and MongoDB are ready." });
    } catch {
      res.status(503).json({ success: false, message: "MongoDB is unavailable." });
    }
  });
  app.use("/api/auth", authRoutes);
  app.use("/api/scraper", scraperRoutes);
  app.use("/api", (_req, res) => {
    res.status(404).json({ success: false, message: "API route not found." });
  });

  if (!renderBackend) {
    app.use(express.static(frontend));
    app.get(["/", "/login", "/help", "/history", "/history/:id", "/results/:id"],
      (_req, res, next) => {
        res.sendFile("index.html", { root: frontend }, (error) => {
          if (!error) return;
          if (error.status === 404) {
            res.status(404).send("Frontend build is missing. Run npm run build at the project root.");
          } else {
            next(error);
          }
        });
      }
    );
  }

  app.use((error, _req, res, _next) => {
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({
      success: false,
      message: status === 400 ? "Invalid request body." :
        status === 413 ? "Request body is too large." : "Unable to complete the request."
    });
  });
  return app;
}
