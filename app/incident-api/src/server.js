const express = require("express");
const path = require("node:path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env")
});

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";

app.use(express.json({ limit: "10kb" }));

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "nexora-incident-api",
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, HOST, () => {
  console.log(`Nexora Incident API running at http://${HOST}:${PORT}`);
});
