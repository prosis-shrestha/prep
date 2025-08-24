const express = require("express");
const cors = require("cors");
const path = require("path");

const setupMiddleware = (app) => {
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "../client/build")));
};

module.exports = setupMiddleware;
