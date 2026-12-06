import mongoose from "mongoose";
import ScrapedData from "../models/ScrapedData.js";
import scrapeWebsite, { ScrapeError } from "../services/scraperService.js";

// ==================================
// SCRAPE WEBSITE AND SAVE TO MONGODB
// ==================================

export const scrapeAndSave = async (req, res) => {
  try {
    const { url } = req.body ?? {};

    if (typeof url !== "string" || !url.trim() || url.length > 2048) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid website URL."
      });
    }

    // Scrape website
    const scrapedResult = await scrapeWebsite(url.trim());

    // Save results in MongoDB
    const savedData = await ScrapedData.create({
      user: req.user._id,
      url: scrapedResult.url,
      title: scrapedResult.title,
      headings: scrapedResult.headings,
      links: scrapedResult.links,
      products: scrapedResult.products,
      productCategories: scrapedResult.productCategories,
      scrapedAt: scrapedResult.scrapedAt
    });

    return res.status(201).json({
      success: true,
      message: "Website scraped and saved successfully!",
      data: savedData
    });

  } catch (error) {
    const scrapeError = error instanceof ScrapeError;
    if (!scrapeError) console.error("Unable to save scrape:", error.name);
    return res.status(scrapeError ? error.status : 500).json({
      success: false,
      message: scrapeError ? error.message : "Unable to save scraped data."
    });
  }
};


// ==================================
// GET USER SCRAPING HISTORY
// ==================================

export const getScrapingHistory = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    // Only fetch records belonging to logged-in user
    const [records, total] = await Promise.all([
      ScrapedData.find({ user: req.user._id })
        .sort({ createdAt: -1, _id: -1 })
        .select("url title scrapedAt")
        .skip(skip)
        .limit(limit)
        .lean(),

      ScrapedData.countDocuments({ user: req.user._id })
    ]);

    return res.status(200).json({
      success: true,
      message: "Scraping history retrieved successfully.",
      total,
      page,
      pages: Math.ceil(total / limit),
      data: records
    });

  } catch (error) {
    console.error("History error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve scraping history."
    });
  }
};


// ==================================
// DELETE SCRAPING HISTORY RECORD
// ==================================

export const deleteScrapedData = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid scraping record ID."
      });
    }

    // Delete only if the record belongs to logged-in user
    const deletedRecord = await ScrapedData.findOneAndDelete({
      _id: id,
      user: req.user._id
    });

    if (!deletedRecord) {
      return res.status(404).json({
        success: false,
        message: "Scraping record not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Scraping record deleted successfully."
    });

  } catch (error) {
    console.error("Delete error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete scraping record."
    });
  }
};

// ==================================
// GET SINGLE SCRAPED RECORD BY ID
// ==================================

export const getScrapedDataById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid record ID."
      });
    }

    const record = await ScrapedData.findOne({
      _id: id,
      user: req.user._id
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Record not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: record
    });

  } catch (error) {
    console.error("Fetch record error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch scraped data."
    });
  }
};
