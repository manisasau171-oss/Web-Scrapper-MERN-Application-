import mongoose from "mongoose";

const webUrl = {
  type: String,
  required: true,
  maxlength: 2048,
  validate: {
    validator(value) {
      try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
      } catch {
        return false;
      }
    },
    message: "A valid HTTP or HTTPS URL is required."
  }
};

const scrapedDataSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    url: {
      ...webUrl,
      trim: true
    },

    title: {
      type: String,
      maxlength: 1000,
      default: "Untitled Page"
    },

    headings: [
      {
        tag: { type: String, required: true, enum: ["h1", "h2", "h3", "h4", "h5", "h6"] },
        text: { type: String, required: true, maxlength: 1000 }
      }
    ],

    links: [
      {
        text: { type: String, maxlength: 1000 },
        url: webUrl
      }
    ],

    products: [
      {
        name: { type: String, required: true, maxlength: 1000 },
        price: { type: String, maxlength: 1000 },
        category: { type: String, maxlength: 1000 },
        rating: { type: String, maxlength: 1000 }
      }
    ],

    productCategories: {
      type: [String],
      default: undefined
    },

    scrapedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: "scraped_data"
  }
);

scrapedDataSchema.index({ user: 1, createdAt: -1, _id: -1 });

const ScrapedData = mongoose.model(
  "ScrapedData",
  scrapedDataSchema
);

export default ScrapedData;
