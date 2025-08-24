const express = require("express");
const Website = require("../models/Website");
const router = express.Router();

// Save changes to a variation
router.post("/:websiteId/:variationId", async (req, res) => {
  try {
    const { websiteId, variationId } = req.params;
    const { changes } = req.body;

    const website = await Website.findById(websiteId);
    if (!website) {
      return res.status(404).send("Website not found");
    }

    const variation = website.variations.id(variationId);
    if (!variation) {
      return res.status(404).send("Variation not found");
    }

    variation.changes = changes;
    await website.save();
    res.status(200).json(variation);
  } catch (error) {
    res.status(500).json({ message: "Error saving variation", error });
  }
});

module.exports = router;
