import mongoose from "mongoose";
import User from "../models/User.js";
import ScrapedData from "../models/ScrapedData.js";

export default async function connectDB() {
  if (!process.env.MONGODB_URI?.trim()) throw new Error("MONGODB_URI is required.");
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: "webscraper",
      serverSelectionTimeoutMS: 10000
    });
    await Promise.all([User.init(), ScrapedData.init()]);
    console.log("Connected to MongoDB database webscraper.");
  } catch (error) {
    await mongoose.disconnect();
    throw new Error(`MongoDB setup failed (${error.code || error.name}). Check the connection string, network access and database permissions.`);
  }
}
