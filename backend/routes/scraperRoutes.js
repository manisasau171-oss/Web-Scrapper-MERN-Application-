
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  scrapeAndSave,
  getScrapingHistory,
  deleteScrapedData,
  getScrapedDataById
} from "../controllers/scraperController.js";

const router = express.Router();

// All scraper routes require authentication
router.use(authMiddleware);

// Scrape website and save results
router.post("/scrape", scrapeAndSave);

// Get user's scraping history
router.get("/history", getScrapingHistory);

// Get a single scraped record by ID
router.get("/:id", getScrapedDataById);

// Delete a scraping record
router.delete("/:id", deleteScrapedData);

export default router;
