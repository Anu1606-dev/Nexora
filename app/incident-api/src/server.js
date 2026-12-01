const express = require("express");
const path = require("node:path");
const client = require("prom-client");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env")
});

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";

// Collect default Node.js process metrics.
client.collectDefaultMetrics({
  prefix: "nexora_"
});

// Count incoming HTTP requests.
const httpRequestsTotal = new client.Counter({
  name: "nexora_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"]
});

// Measure HTTP request duration.
const httpRequestDuration = new client.Histogram({
  name: "nexora_http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

app.use(express.json({ limit: "10kb" }));

// Record requests, excluding the metrics endpoint itself.
app.use((req, res, next) => {
  if (req.path === "/metrics") {
    return next();
  }

  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const duration =
      Number(process.hrtime.bigint() - start) / 1e9;

    const labels = {
      method: req.method,
      route: req.route?.path || req.path,
      status_code: String(res.statusCode)
    };

    httpRequestsTotal.inc(labels);
    httpRequestDuration.observe(labels, duration);
  });

  next();
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "nexora-incident-api",
    timestamp: new Date().toISOString()
  });
});

// Prometheus scrapes this endpoint.
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.listen(PORT, HOST, () => {
  console.log(
    `Nexora Incident API running at http://${HOST}:${PORT}`
  );
});
