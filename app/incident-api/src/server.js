const express = require("express");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const client = require("prom-client");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env")
});

const app = express();

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  (process.env.NODE_ENV === "production"
    ? ""
    : "http://localhost:5173,http://127.0.0.1:5173")
)
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

// Restrict browser access to explicitly configured dashboard origins.
app.use((req, res, next) => {
  const origin = req.get("Origin");

  res.vary("Origin");

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      error: "Origin is not allowed by the Nexora API."
    });
  }

  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";

const SCENARIOS = {
  service_unavailable: {
    severity: "critical",
    title: "Simulated service unavailable",
    description: "The checkout service is returning HTTP 503."
  },
  high_error_rate: {
    severity: "high",
    title: "Elevated application error rate",
    description: "The demo error endpoint is returning HTTP 500."
  },
  high_latency: {
    severity: "warning",
    title: "Elevated application latency",
    description: "The demo latency endpoint is responding slowly."
  }
};

let activeScenario = null;
const incidents = [];

client.collectDefaultMetrics({ prefix: "nexora_" });

const httpRequestsTotal = new client.Counter({
  name: "nexora_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"]
});

const httpRequestDuration = new client.Histogram({
  name: "nexora_http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

const simulationRequestsTotal = new client.Counter({
  name: "nexora_simulation_requests_total",
  help: "Total requests to simulated demo endpoints",
  labelNames: ["scenario", "status_code"]
});

const simulationRequestDuration = new client.Histogram({
  name: "nexora_simulation_request_duration_seconds",
  help: "Duration of simulated demo endpoint requests",
  labelNames: ["scenario"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

const scenarioActive = new client.Gauge({
  name: "nexora_simulation_scenario_active",
  help: "Whether a simulated incident scenario is active (1) or inactive (0)",
  labelNames: ["scenario"]
});

for (const scenario of Object.keys(SCENARIOS)) {
  scenarioActive.set({ scenario }, 0);
}

app.use(express.json({ limit: "10kb" }));

// Record general HTTP request metrics.
app.use((req, res, next) => {
  if (req.path === "/metrics") return next();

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

// Start a controlled incident scenario.
app.post("/simulation/start", (req, res) => {
  const { scenario } = req.body || {};

  if (!scenario || !SCENARIOS[scenario]) {
    return res.status(400).json({
      error: "Invalid scenario",
      allowedScenarios: Object.keys(SCENARIOS)
    });
  }

  if (activeScenario) {
    return res.status(409).json({
      error: "Another scenario is already active",
      activeScenario
    });
  }

  const definition = SCENARIOS[scenario];
  const incident = {
    id: randomUUID(),
    scenario,
    title: definition.title,
    description: definition.description,
    severity: definition.severity,
    status: "open",
    startedAt: new Date().toISOString(),
    resolvedAt: null,
    evidence: [
      `Scenario activated: ${scenario}`,
      definition.description
    ]
  };

  activeScenario = scenario;
  scenarioActive.set({ scenario }, 1);
  incidents.unshift(incident);

  return res.status(201).json({
    message: "Simulation started",
    incident
  });
});

// Stop the active scenario and resolve its incident.
app.post("/simulation/stop", (req, res) => {
  if (!activeScenario) {
    return res.status(409).json({
      error: "No simulation is currently active"
    });
  }

  const stoppedScenario = activeScenario;
  scenarioActive.set({ scenario: stoppedScenario }, 0);

  const incident = incidents.find(
    item => item.scenario === stoppedScenario &&
      item.status === "open"
  );

  if (incident) {
    incident.status = "resolved";
    incident.resolvedAt = new Date().toISOString();
    incident.evidence.push("Simulation stopped; incident resolved.");
  }

  activeScenario = null;

  return res.status(200).json({
    message: "Simulation stopped",
    incident
  });
});

// List incident records.
app.get("/incidents", (req, res) => {
  res.json({
    count: incidents.length,
    incidents
  });
});

// Get one incident by ID.
app.get("/incidents/:id", (req, res) => {
  const incident = incidents.find(
    item => item.id === req.params.id
  );

  if (!incident) {
    return res.status(404).json({
      error: "Incident not found"
    });
  }

  res.json(incident);
});

// Measure demo endpoint traffic separately.
app.use("/demo", (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const duration =
      Number(process.hrtime.bigint() - start) / 1e9;

    simulationRequestsTotal.inc({
      scenario: activeScenario || "normal",
      status_code: String(res.statusCode)
    });

    simulationRequestDuration.observe(
      { scenario: activeScenario || "normal" },
      duration
    );
  });

  next();
});

// Simulated checkout availability.
app.get("/demo/checkout", (req, res) => {
  if (activeScenario === "service_unavailable") {
    return res.status(503).json({
      status: "unavailable",
      scenario: activeScenario
    });
  }

  res.json({ status: "available" });
});

// Simulated application errors.
app.get("/demo/error", (req, res) => {
  if (activeScenario === "high_error_rate") {
    return res.status(500).json({
      error: "Simulated internal server error",
      scenario: activeScenario
    });
  }

  res.json({ status: "success" });
});

// Simulated high latency.
app.get("/demo/latency", async (req, res) => {
  const delay = activeScenario === "high_latency" ? 2000 : 50;

  await new Promise(resolve => setTimeout(resolve, delay));

  res.json({
    status: "success",
    simulatedDelayMs: delay
  });
});

// Prometheus metrics endpoint.
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.listen(PORT, HOST, () => {
  console.log(
    `Nexora Incident API running at http://${HOST}:${PORT}`
  );
});
