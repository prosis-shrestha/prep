const express = require("express");
const Website = require("../models/Website");
const router = express.Router();

// Get all websites
router.get("/", async (req, res) => {
  try {
    const websites = await Website.find().populate("variations");
    res.json(websites);
  } catch (error) {
    res.status(500).json({ message: "Error fetching websites", error });
  }
});

// Add a new website or get an existing one
router.post("/", async (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ message: "URL is required" });
  }
  try {
    let website = await Website.findOne({ originalUrl: url });
    if (!website) {
      website = new Website({ originalUrl: url });
      // Add a default first variation
      website.variations.push({ name: "Variation 1", changes: [] });
      await website.save();
    }
    res.status(201).json(website);
  } catch (error) {
    res.status(500).json({ message: "Error saving website", error });
  }
});

module.exports = router;
