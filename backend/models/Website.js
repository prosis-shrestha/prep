const mongoose = require("mongoose");

const changeSchema = new mongoose.Schema({
  selector: String,
  newText: String,
});

const variationSchema = new mongoose.Schema({
  name: { type: String, default: "Variation 1" },
  changes: [changeSchema],
});

const websiteSchema = new mongoose.Schema({
  originalUrl: { type: String, required: true, unique: true },
  variations: [variationSchema],
});

module.exports = mongoose.model("Website", websiteSchema);
