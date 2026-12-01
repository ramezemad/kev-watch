import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Loader from "../components/Loader";
import { fetchKevCatalog, nvdUrl, type KevCatalog } from "../api/kev";
import { useAuth } from "../context/AuthContext";
import {
  additionsByMonth,
  filterVulnerabilities,
  summarize,
  topCwes,
  topVendors,
} from "../features/kev/analytics";
import "./Dashboard.css";

const TABLE_LIMIT = 25;
const ACCENT = "#14b8a6";
const GRID = "#24324d";
const AXIS = "#94a3b8";
const tooltipStyle = { background: "#111a2b", border: "1px solid #24324d", borderRadius: 8 };

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; catalog: KevCatalog };

export default function Dashboard() {
  const { user } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [ransomwareOnly, setRansomwareOnly] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchKevCatalog(controller.signal)
      .then((catalog) => setState({ status: "ready", catalog }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: err instanceof Error ? err.message : "Failed to load the KEV catalog",
        });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setReloadKey((k) => k + 1);
  }, []);

  const vulns = useMemo(() => (state.status === "ready" ? state.catalog.vulnerabilities : []), [state]);
  const summary = useMemo(() => summarize(vulns), [vulns]);
  const monthly = useMemo(() => additionsByMonth(vulns), [vulns]);
  const vendors = useMemo(() => topVendors(vulns, 8), [vulns]);
  const cwes = useMemo(() => topCwes(vulns, 6), [vulns]);
  const filtered = useMemo(
    () => filterVulnerabilities(vulns, { query, ransomwareOnly }),
    [vulns, query, ransomwareOnly],
  );

  if (state.status === "loading") return <Loader label="Loading the KEV catalog..." />;

  if (state.status === "error") {
    return (
      <div className="dashboard">
        <div className="alert" role="alert">
          Could not load the catalog: {state.message}
        </div>
        <button type="button" className="btn" onClick={retry} style={{ marginTop: "1rem" }}>
          Try again
        </button>
      </div>
    );
  }

  const { catalog } = state;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Known Exploited Vulnerabilities</h1>
          <p className="muted">
            Welcome, {user?.username}. Vulnerabilities CISA has confirmed are exploited in the wild.
          </p>
        </div>
        <p className="muted small">
          Catalog {catalog.catalogVersion} ·{" "}
          <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener noreferrer">
            Source: CISA
          </a>
        </p>
      </header>

      {vulns.length === 0 ? (
        <div className="card">No vulnerabilities in the catalog.</div>
      ) : (
        <>
          <section className="stats" aria-label="Summary">
            <Stat label="Total in catalog" value={summary.total} />
            <Stat label="Added in last 30 days" value={summary.addedLast30Days} />
            <Stat label="Used in ransomware" value={summary.ransomwareKnown} />
            <Stat label="Vendors affected" value={summary.vendors} />
          </section>

          <section className="charts">
            <div className="card">
              <h2>Added per month</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={monthly}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="label" stroke={AXIS} fontSize={12} />
                  <YAxis stroke={AXIS} fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="Added" fill={ACCENT} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h2>Most affected vendors</h2>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={vendors} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid stroke={GRID} horizontal={false} />
                  <XAxis type="number" stroke={AXIS} fontSize={12} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" stroke={AXIS} fontSize={12} width={90} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="Vulnerabilities" fill={ACCENT} radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h2>Most common weaknesses</h2>
              <ol className="cwe-list">
                {cwes.map((c) => (
                  <li key={c.name}>
                    <a
                      href={`https://cwe.mitre.org/data/definitions/${c.name.slice(4)}.html`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {c.name}
                    </a>
                    <span className="muted">{c.count}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="card" aria-labelledby="recent-title">
            <div className="table-toolbar">
              <h2 id="recent-title">Recently added</h2>
              <div className="filters">
                <label className="sr-only" htmlFor="kev-search">Search</label>
                <input
                  id="kev-search"
                  type="search"
                  placeholder="Search CVE, vendor or product"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  maxLength={100}
                />
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={ransomwareOnly}
                    onChange={(e) => setRansomwareOnly(e.target.checked)}
                  />
                  Ransomware only
                </label>
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="muted">No matches.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">CVE</th>
                      <th scope="col">Vendor / product</th>
                      <th scope="col">Vulnerability</th>
                      <th scope="col">Added</th>
                      <th scope="col">Ransomware</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, TABLE_LIMIT).map((v) => {
                      const href = nvdUrl(v.cveID);
                      return (
                        <tr key={v.cveID}>
                          <td className="mono nowrap">
                            {href ? (
                              <a href={href} target="_blank" rel="noopener noreferrer">{v.cveID}</a>
                            ) : (
                              v.cveID
                            )}
                          </td>
                          <td>
                            {v.vendorProject}
                            <div className="muted small">{v.product}</div>
                          </td>
                          <td title={v.shortDescription}>{v.vulnerabilityName}</td>
                          <td className="nowrap">{v.dateAdded}</td>
                          <td>{v.knownRansomwareCampaignUse ? <span className="badge">Known</span> : <span className="muted">-</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="muted small">
              Showing {Math.min(filtered.length, TABLE_LIMIT)} of {filtered.length.toLocaleString("en-US")} matches.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card stat">
      <span className="stat-value">{value.toLocaleString("en-US")}</span>
      <span className="muted small">{label}</span>
    </div>
  );
}
