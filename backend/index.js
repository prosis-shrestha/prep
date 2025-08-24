const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// Import routes
const websiteRoutes = require("./routes/websites");
const variationRoutes = require("./routes/variations");
const proxyRoutes = require("./routes/proxy");

const app = express();
const PORT = process.env.PORT || 5001;

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "client/build")));

// --- MongoDB Connection ---
// IMPORTANT: Replace with your MongoDB connection string
const MONGO_URI = "mongodb://localhost:27017/vwo-proxy-editor";

mongoose
  .connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

// --- API Routes ---
app.use("/api/websites", websiteRoutes);
app.use("/api/variations", variationRoutes);
app.use("/proxy", proxyRoutes);

// --- Serve React App ---
// This should be the last route
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "client/build", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
