import { useCallback, useEffect, useMemo, useState } from "react";

const trimTrailingSlash = value => value?.replace(/\/+$/, "") || "";

const API =
  trimTrailingSlash(import.meta.env.VITE_INCIDENT_API_URL) || "/backend";

const AI =
  trimTrailingSlash(import.meta.env.VITE_AI_ENGINE_URL) || "/ai";

const GRAFANA_URL =
  trimTrailingSlash(import.meta.env.VITE_GRAFANA_URL) ||
  (import.meta.env.DEV ? "http://localhost:3001" : "");

const PROMETHEUS_URL =
  trimTrailingSlash(import.meta.env.VITE_PROMETHEUS_URL) ||
  (import.meta.env.DEV ? "http://localhost:9090" : "");

const SCENARIOS = [
  {
    id: "service_unavailable",
    label: "Service unavailable",
    severity: "critical",
    description: "Simulate checkout HTTP 503 responses."
  },
  {
    id: "high_error_rate",
    label: "High error rate",
    severity: "high",
    description: "Simulate application HTTP 500 responses."
  },
  {
    id: "high_latency",
    label: "High latency",
    severity: "warning",
    description: "Simulate slow application responses."
  }
];

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function duration(start, end) {
  if (!start) return "—";
  const seconds = Math.max(
    0,
    Math.floor(((end ? new Date(end) : new Date()) - new Date(start)) / 1000)
  );

  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function Badge({ children, type = "neutral" }) {
  return <span className={`badge badge-${type}`}>{children}</span>;
}

function MetricCard({ label, value, detail, tone = "default" }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <p className="metric-label">{label}</p>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  );
}

function App() {
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [aiHealth, setAiHealth] = useState(null);
  const [apiHealth, setApiHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [scenario, setScenario] = useState(SCENARIOS[0].id);
  const [analysis, setAnalysis] = useState(null);
  const [analysisIncidentId, setAnalysisIncidentId] = useState(null);
  const [analysisError, setAnalysisError] = useState("");

  const selectedIncident = useMemo(
    () => incidents.find(item => item.id === selectedId) || incidents[0] || null,
    [incidents, selectedId]
  );

  const activeIncident = useMemo(
    () => incidents.find(item => item.status === "open") || null,
    [incidents]
  );

  const refresh = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);

    try {
      const [incidentData, apiStatus, aiStatus] = await Promise.all([
        request(`${API}/incidents`),
        request(`${API}/health`),
        request(`${AI}/health`)
      ]);

      setIncidents(incidentData.incidents || []);
      setApiHealth(apiStatus);
      setAiHealth(aiStatus);
      setError("");

      setSelectedId(current => {
        const stillExists = incidentData.incidents?.some(i => i.id === current);
        return stillExists ? current : incidentData.incidents?.[0]?.id || null;
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => refresh(true), 10000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function startSimulation() {
    setBusy(true);
    setError("");
    setNotice("");
    setAnalysis(null);
    setAnalysisError("");

    try {
      const result = await request(`${API}/simulation/start`, {
        method: "POST",
        body: JSON.stringify({ scenario })
      });

      setNotice(result.message || "Simulation started.");
      setSelectedId(result.incident?.id || null);
      await refresh(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function stopSimulation() {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await request(`${API}/simulation/stop`, {
        method: "POST"
      });

      setNotice(result.message || "Simulation stopped.");
      await refresh(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function analyzeIncident(incident) {
    if (!incident) return;

    setAnalysis(null);
    setAnalysisError("");
    setAnalysisIncidentId(incident.id);
    setBusy(true);

    try {
      const result = await request(`${AI}/api/analyze`, {
        method: "POST",
        body: JSON.stringify({
          incident_id: incident.id,
          scenario: incident.scenario,
          severity: incident.severity,
          title: incident.title,
          description: incident.description,
          evidence: incident.evidence || []
        })
      });

      setAnalysis(result);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const openCount = incidents.filter(i => i.status === "open").length;
  const resolvedCount = incidents.filter(i => i.status === "resolved").length;
  const criticalCount = incidents.filter(
    i => i.severity === "critical" && i.status === "open"
  ).length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark">N</span>
          <span>
            <strong>NEXORA</strong>
            <small>OPERATIONS CENTER</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <a className="nav-item active" href="#overview">
          <span>◫</span> Overview
        </a>
        <a className="nav-item" href="#incidents">
          <span>◎</span> Incidents
        </a>
        <a className="nav-item" href="#simulation">
          <span>⌁</span> Simulations
        </a>
        <a className="nav-item" href="#investigation">
          <span>✳</span> AI Investigation
        </a>

        <div className="sidebar-label monitoring-label">OBSERVABILITY</div>
        {GRAFANA_URL && (
          <a className="nav-item" href={GRAFANA_URL} target="_blank" rel="noreferrer">
            <span>▥</span> Grafana <span className="external">↗</span>
          </a>
        )}
        {PROMETHEUS_URL && (
          <a className="nav-item" href={PROMETHEUS_URL} target="_blank" rel="noreferrer">
            <span>⌗</span> Prometheus <span className="external">↗</span>
          </a>
        )}

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            {import.meta.env.DEV ? "Local environment" : "Hosted environment"}
          </div>
          <p>Turning operational signals into actionable intelligence.</p>
          <small>NEXORA · {import.meta.env.DEV ? "DEVELOPMENT" : "HOSTED"} BUILD</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / <strong>Overview</strong></div>
            <h1>Operations overview</h1>
            <p className="page-subtitle">Monitor incidents, investigate signals and coordinate response.</p>
          </div>
          <div className="topbar-actions">
            <span className="environment-pill"><span className="status-dot" /> LOCAL</span>
            <button className="button button-secondary" onClick={() => refresh(true)} disabled={refreshing}>
              {refreshing ? "Refreshing…" : "↻ Refresh"}
            </button>
          </div>
        </header>

        {error && (
          <div className="alert alert-error" role="alert">
            <strong>Connection issue</strong>
            <span>{error}</span>
            <button onClick={() => refresh()}>Retry</button>
          </div>
        )}

        {notice && (
          <div className="alert alert-success" role="status">
            <span>{notice}</span>
            <button onClick={() => setNotice("")}>Dismiss</button>
          </div>
        )}

        <section id="overview" className="section-block">
          <div className="section-heading">
            <div>
              <h2>System snapshot</h2>
              <p>Live data from the Nexora incident API</p>
            </div>
            <span className="updated-label">
              {loading ? "Loading data…" : "Auto-refresh · 10 seconds"}
            </span>
          </div>

          <div className="metrics-grid">
            <MetricCard label="TOTAL INCIDENTS" value={loading ? "—" : incidents.length} detail="Recorded in this session" />
            <MetricCard label="OPEN INCIDENTS" value={loading ? "—" : openCount} detail="Require attention" tone={openCount ? "warning" : "default"} />
            <MetricCard label="CRITICAL OPEN" value={loading ? "—" : criticalCount} detail="Highest severity" tone={criticalCount ? "critical" : "default"} />
            <MetricCard label="RESOLVED" value={loading ? "—" : resolvedCount} detail="Closed incidents" tone="success" />
          </div>
        </section>

        <section className="service-strip">
          <div className="service-heading">
            <div>
              <h2>Service health</h2>
              <p>Connectivity checks for local platform services</p>
            </div>
          </div>
          <div className="service-items">
            <div className="service-item">
              <span className={`service-indicator ${apiHealth?.status === "healthy" ? "up" : "down"}`} />
              <div><strong>Incident API</strong><small>{apiHealth?.status || "Checking…"}</small></div>
            </div>
            <div className="service-item">
              <span className={`service-indicator ${aiHealth?.status === "healthy" ? "up" : "down"}`} />
              <div><strong>AI Engine</strong><small>{aiHealth?.status || "Checking…"}</small></div>
            </div>
            {GRAFANA_URL && (
              <div className="service-item">
                <span className="service-indicator up" />
                <div><strong>Grafana</strong><small>Open dashboard ↗</small></div>
                <a href={GRAFANA_URL} target="_blank" rel="noreferrer" aria-label="Open Grafana">↗</a>
              </div>
            )}
            {PROMETHEUS_URL && (
              <div className="service-item">
                <span className="service-indicator up" />
                <div><strong>Prometheus</strong><small>Open metrics ↗</small></div>
                <a href={PROMETHEUS_URL} target="_blank" rel="noreferrer" aria-label="Open Prometheus">↗</a>
              </div>
            )}
          </div>
          {aiHealth && (
            <p className="service-footnote">
              AI model: {aiHealth.model || "Not reported"} · Gemini configured: {aiHealth.gemini_configured ? "Yes" : "No"}
            </p>
          )}
        </section>

        <div className="content-grid">
          <section id="incidents" className="panel incident-panel">
            <div className="panel-heading">
              <div>
                <h2>Incident queue</h2>
                <p>Most recent incidents first</p>
              </div>
              <Badge type="neutral">{incidents.length} records</Badge>
            </div>

            {loading ? (
              <div className="empty-state">Loading incidents…</div>
            ) : incidents.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">◎</span>
                <strong>No incidents recorded</strong>
                <p>Start a simulation to create your first incident.</p>
              </div>
            ) : (
              <div className="incident-list">
                {incidents.map(incident => (
                  <button
                    className={`incident-row ${selectedIncident?.id === incident.id ? "selected" : ""}`}
                    key={incident.id}
                    onClick={() => {
                      setSelectedId(incident.id);
                      setAnalysis(null);
                      setAnalysisError("");
                    }}
                  >
                    <span className={`severity-rail severity-${incident.severity}`} />
                    <span className="incident-row-main">
                      <strong>{incident.title}</strong>
                      <small>{incident.id.slice(0, 8)} · {formatDate(incident.startedAt)}</small>
                    </span>
                    <span className="incident-row-meta">
                      <Badge type={incident.severity}>{incident.severity}</Badge>
                      <Badge type={incident.status}>{incident.status}</Badge>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="panel detail-panel">
            <div className="panel-heading">
              <div>
                <h2>Incident details</h2>
                <p>Evidence and response context</p>
              </div>
              {selectedIncident && <Badge type={selectedIncident.status}>{selectedIncident.status}</Badge>}
            </div>

            {!selectedIncident ? (
              <div className="empty-state compact">Select an incident to inspect its details.</div>
            ) : (
              <div className="detail-content">
                <Badge type={selectedIncident.severity}>{selectedIncident.severity} severity</Badge>
                <h3>{selectedIncident.title}</h3>
                <p className="detail-description">{selectedIncident.description}</p>

                <div className="detail-facts">
                  <div><span>Scenario</span><strong>{selectedIncident.scenario}</strong></div>
                  <div><span>Duration</span><strong>{duration(selectedIncident.startedAt, selectedIncident.resolvedAt)}</strong></div>
                  <div><span>Started</span><strong>{formatDate(selectedIncident.startedAt)}</strong></div>
                  <div><span>Resolved</span><strong>{formatDate(selectedIncident.resolvedAt)}</strong></div>
                </div>

                <div className="evidence-block">
                  <h4>Recorded evidence</h4>
                  <ul>
                    {(selectedIncident.evidence || []).map((item, index) => (
                      <li key={`${index}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <button
                  className="button button-primary full-width"
                  onClick={() => analyzeIncident(selectedIncident)}
                  disabled={busy || !aiHealth?.gemini_configured}
                >
                  {busy && analysisIncidentId === selectedIncident.id ? "Investigating…" : "✳  Analyse with Gemini"}
                </button>
                {!aiHealth?.gemini_configured && (
                  <p className="inline-note">Gemini is not configured or the AI Engine is unavailable.</p>
                )}
              </div>
            )}
          </section>
        </div>

        <section id="simulation" className="panel simulation-panel">
          <div className="panel-heading">
            <div>
              <h2>Incident simulation</h2>
              <p>Generate controlled scenarios for monitoring and investigation.</p>
            </div>
            <Badge type={activeIncident ? "warning" : "success"}>
              {activeIncident ? "Simulation active" : "No active incident"}
            </Badge>
          </div>

          <div className="simulation-controls">
            <label className="scenario-select">
              <span>Choose a scenario</span>
              <select value={scenario} onChange={event => setScenario(event.target.value)} disabled={busy || Boolean(activeIncident)}>
                {SCENARIOS.map(item => (
                  <option value={item.id} key={item.id}>{item.label}</option>
                ))}
              </select>
              <small>{SCENARIOS.find(item => item.id === scenario)?.description}</small>
            </label>
            <div className="simulation-actions">
              <button className="button button-primary" onClick={startSimulation} disabled={busy || Boolean(activeIncident)}>
                ▶ Start simulation
              </button>
              <button className="button button-danger" onClick={stopSimulation} disabled={busy || !activeIncident}>
                ■ Stop and resolve
              </button>
            </div>
          </div>
          {activeIncident && (
            <p className="inline-note">
              Active scenario: <strong>{activeIncident.scenario}</strong>. Stop it before starting another simulation.
            </p>
          )}
        </section>

        <section id="investigation" className="panel investigation-panel">
          <div className="panel-heading">
            <div>
              <h2>AI investigation</h2>
              <p>Gemini analysis grounded in Nexora's local troubleshooting runbooks</p>
            </div>
            <Badge type="neutral">Advisory only</Badge>
          </div>

          {analysisError && (
            <div className="alert alert-error nested-alert">
              <strong>Analysis unavailable</strong>
              <span>{analysisError}</span>
            </div>
          )}

          {!analysis && !analysisError ? (
            <div className="empty-state compact">
              <span className="empty-icon">✳</span>
              <strong>No analysis generated yet</strong>
              <p>Select an incident and choose Analyse with Gemini.</p>
            </div>
          ) : analysis ? (
            <div className="analysis-content">
              <div className="analysis-summary">
                <span className="analysis-kicker">GENERATED SUMMARY</span>
                <p>{analysis.summary}</p>
              </div>

              <div className="analysis-grid">
                <div className="analysis-section">
                  <h4>Observed facts</h4>
                  <ul>{(analysis.observed_facts || []).map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
                <div className="analysis-section">
                  <h4>Possible root causes</h4>
                  <ul>{(analysis.possible_root_causes || []).map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
                <div className="analysis-section">
                  <h4>Recommended checks</h4>
                  <ul>{(analysis.recommended_checks || []).map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
                <div className="analysis-section">
                  <h4>Safety notes</h4>
                  <ul>{(analysis.safety_notes || []).map((item, i) => <li key={i}>{item}</li>)}</ul>
                </div>
              </div>

              <div className="runbook-section">
                <div className="runbook-heading">
                  <h4>Retrieved runbook references</h4>
                  <span>{analysis.runbook_references?.length || 0} passages</span>
                </div>
                {(analysis.runbook_references || []).map((ref, i) => (
                  <article className="runbook-card" key={`${ref.source}-${ref.section}-${i}`}>
                    <div className="runbook-meta">
                      <strong>{ref.source}</strong>
                      <Badge type="neutral">{Math.round(ref.relevance_score * 100)}% relevance</Badge>
                    </div>
                    <span>{ref.section}</span>
                    <p>{ref.excerpt}</p>
                  </article>
                ))}
              </div>
              <p className="advisory-note">⚠ AI-generated causes are hypotheses, not confirmed findings. Recommendations require human review. No automated remediation is performed.</p>
            </div>
          ) : null}
        </section>

        <footer className="footer">
          <span>NEXORA · OPERATIONAL INTELLIGENCE PLATFORM</span>
          <span>Local development environment · Synthetic incident data</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
