
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowUpRight, BarChart3, CheckCircle2,
  CircleAlert, Clock3, CloudUpload, Database, FileSpreadsheet,
  LayoutDashboard, LoaderCircle, RefreshCw, Search, ShoppingBag,
  XCircle, Zap
} from "lucide-react";

import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip
} from "recharts";

import "./App.css";

const API = "http://127.0.0.1:8000";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

function App() {
  const [metrics, setMetrics] = useState(null);
  const [orders, setOrders] = useState([]);
  const [runs, setRuns] = useState([]);
  const [rejections, setRejections] = useState([]);
  const [apiOnline, setApiOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");

  async function loadDashboard() {
    setLoading(true);

    try {
      const [metricRes, orderRes, runRes, rejectionRes, healthRes] =
        await Promise.all([
          fetch(`${API}/api/metrics`),
          fetch(`${API}/api/orders`),
          fetch(`${API}/api/runs`),
          fetch(`${API}/api/rejections`),
          fetch(`${API}/api/health`)
        ]);

      if (![metricRes, orderRes, runRes, rejectionRes, healthRes]
        .every((response) => response.ok)) {
        throw new Error("One or more API requests failed.");
      }

      const [metricData, orderData, runData, rejectionData] =
        await Promise.all([
          metricRes.json(),
          orderRes.json(),
          runRes.json(),
          rejectionRes.json()
        ]);

      setMetrics(metricData);
      setOrders(orderData);
      setRuns(runData);
      setRejections(rejectionData);
      setApiOnline(true);
    } catch (error) {
      setApiOnline(false);
      setMessage({
        type: "error",
        text: "Could not connect to the backend. Check that FastAPI is running."
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setMessage({ type: "error", text: "Please select a CSV file." });
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setMessage(null);

    try {
      const response = await fetch(`${API}/api/ingest`, {
        method: "POST",
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Upload failed.");
      }

      const summary = result.summary;
      setMessage({
        type: "success",
        text: `Pipeline complete: ${summary.inserted_records} inserted, ${summary.rejected_records} rejected, ${summary.duplicate_records} duplicates.`
      });

      await loadDashboard();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  const chartData = useMemo(() => {
    const totals = {};

    orders.forEach((order) => {
      if (order.status === "paid") {
        totals[order.product] =
          (totals[order.product] || 0) +
          Number(order.quantity) * Number(order.unit_price);
      }
    });

    return Object.entries(totals)
      .map(([product, revenue]) => ({ product, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders]);

  const filteredOrders = orders.filter((order) =>
    [order.order_id, order.customer, order.product, order.status]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const navItems = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Orders", icon: ShoppingBag },
    { label: "Pipelines", icon: Activity },
    { label: "Rejected Data", icon: CircleAlert }
  ];

  const cards = [
    {
      label: "Total Orders",
      value: metrics?.total_orders ?? "—",
      icon: ShoppingBag,
      note: "Records successfully stored",
      color: "blue"
    },
    {
      label: "Total Revenue",
      value: money(metrics?.revenue),
      icon: BarChart3,
      note: "From paid orders",
      color: "green"
    },
    {
      label: "Paid Orders",
      value: metrics?.paid_orders ?? "—",
      icon: CheckCircle2,
      note: "Successfully completed",
      color: "purple"
    },
    {
      label: "Pending Orders",
      value: metrics?.pending_orders ?? "—",
      icon: Clock3,
      note: "Awaiting payment",
      color: "orange"
    }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Zap size={22} /></div>
          <div>
            <h1>DataPulse</h1>
            <span>DATA INTELLIGENCE</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-link ${activePage === label ? "active" : ""}`}
              onClick={() => setActivePage(label)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Rejected Data" && rejections.length > 0 && (
                <span className="nav-count">{rejections.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="storage-card">
            <div className="storage-icon"><Database size={18} /></div>
            <strong>Data storage</strong>
            <p>SQLite database</p>
            <div className="storage-status">
              <span className="status-dot" /> Connected locally
            </div>
          </div>
          <div className="profile">
            <div className="avatar">DP</div>
            <div>
              <strong>DataPulse Admin</strong>
              <span>Workspace owner</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="top-actions">
            <div className={`api-status ${apiOnline ? "online" : "offline"}`}>
              <span className="status-dot" />
              {apiOnline ? "API Connected" : "API Offline"}
            </div>
            <button
              className="icon-button"
              onClick={loadDashboard}
              title="Refresh dashboard"
              disabled={loading}
            >
              <RefreshCw size={17} className={loading ? "spin" : ""} />
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">YOUR DATA, IN FOCUS</div>
              <h2>{activePage === "Overview" ? "Dashboard overview" : activePage}</h2>
              <p>
                {activePage === "Overview"
                  ? "Monitor your orders, revenue and data pipeline performance."
                  : `Explore your ${activePage.toLowerCase()} data and activity.`}
              </p>
            </div>
            <label className={`upload-button ${uploading ? "disabled" : ""}`}>
              {uploading
                ? <LoaderCircle size={17} className="spin" />
                : <CloudUpload size={17} />}
              {uploading ? "Processing..." : "Upload CSV"}
              <input
                type="file"
                accept=".csv"
                onChange={handleUpload}
                disabled={uploading}
                hidden
              />
            </label>
          </section>

          {message && (
            <div className={`alert ${message.type}`}>
              {message.type === "success"
                ? <CheckCircle2 size={18} />
                : <CircleAlert size={18} />}
              <span>{message.text}</span>
              <button onClick={() => setMessage(null)} aria-label="Dismiss">
                <XCircle size={17} />
              </button>
            </div>
          )}

          <section className="metrics-grid">
            {cards.map(({ label, value, icon: Icon, note, color }) => (
              <article className="metric-card" key={label}>
                <div className="metric-top">
                  <span>{label}</span>
                  <div className={`metric-icon ${color}`}><Icon size={19} /></div>
                </div>
                <div className="metric-value">
                  {loading ? <span className="skeleton" /> : value}
                </div>
                <div className="metric-note">{note}</div>
              </article>
            ))}
          </section>

          <section className="secondary-metrics">
            <div className="mini-metric">
              <div className="mini-icon orange"><CircleAlert size={18} /></div>
              <div><span>Rejected records</span><strong>{metrics?.rejected_records ?? "—"}</strong></div>
            </div>
            <div className="mini-metric">
              <div className="mini-icon blue"><Activity size={18} /></div>
              <div><span>Pipeline runs</span><strong>{metrics?.pipeline_runs ?? "—"}</strong></div>
            </div>
            <div className="mini-metric">
              <div className="mini-icon green"><Database size={18} /></div>
              <div><span>Stored records</span><strong>{orders.length}</strong></div>
            </div>
          </section>

          {(activePage === "Overview" || activePage === "Orders") && (
            <section className="content-grid">
              <article className="panel chart-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Revenue by product</h3>
                    <p>Paid order revenue breakdown</p>
                  </div>
                  <span className="panel-tag">INR</span>
                </div>

                {chartData.length > 0 ? (
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 12, right: 10, left: 0, bottom: 4 }}>
                        <CartesianGrid stroke="#253044" strokeDasharray="4 4" vertical={false} />
                        <XAxis dataKey="product" tick={{ fill: "#8c9bb1", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis
                          tick={{ fill: "#8c9bb1", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(value) => `₹${value / 1000}k`}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(117, 148, 190, 0.08)" }}
                          contentStyle={{
                            background: "#151f30",
                            border: "1px solid #2b3a50",
                            borderRadius: 10,
                            color: "#fff"
                          }}
                          formatter={(value) => [money(value), "Revenue"]}
                        />
                        <Bar dataKey="revenue" fill="#6b8cff" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-chart">
                    <BarChart3 size={30} />
                    <p>No paid product revenue yet</p>
                  </div>
                )}
              </article>

              <article className="panel pipeline-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Pipeline activity</h3>
                    <p>Latest ingestion summary</p>
                  </div>
                  <div className="activity-icon"><Activity size={18} /></div>
                </div>

                <div className="pipeline-highlight">
                  <div className="pipeline-number">{metrics?.pipeline_runs ?? 0}</div>
                  <div>
                    <strong>Total executions</strong>
                    <span>Recorded pipeline runs</span>
                  </div>
                </div>

                <div className="pipeline-stats">
                  <div><span>Inserted</span><strong>{metrics?.total_orders ?? 0}</strong></div>
                  <div><span>Rejected</span><strong>{metrics?.rejected_records ?? 0}</strong></div>
                  <div><span>Pending</span><strong>{metrics?.pending_orders ?? 0}</strong></div>
                </div>

                <button className="text-action" onClick={() => setActivePage("Pipelines")}>
                  View pipeline history <ArrowUpRight size={15} />
                </button>
              </article>
            </section>
          )}

          {(activePage === "Overview" || activePage === "Orders") && (
            <section className="panel table-panel">
              <div className="panel-heading table-heading">
                <div>
                  <h3>Recent orders</h3>
                  <p>Your latest processed order records</p>
                </div>
                <div className="table-tools">
                  <div className="search-box">
                    <Search size={15} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search orders..."
                    />
                  </div>
                  {activePage === "Overview" && (
                    <button className="text-action" onClick={() => setActivePage("Orders")}>
                      View all <ArrowUpRight size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>ORDER ID</th>
                      <th>CUSTOMER</th>
                      <th>PRODUCT</th>
                      <th>QUANTITY</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.slice(0, activePage === "Overview" ? 5 : 50).map((order) => (
                      <tr key={order.order_id}>
                        <td className="order-id">{order.order_id}</td>
                        <td>{order.customer}</td>
                        <td>{order.product}</td>
                        <td>{order.quantity}</td>
                        <td className="amount">{money(order.quantity * order.unit_price)}</td>
                        <td>
                          <span className={`status-pill ${order.status}`}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredOrders.length === 0 && (
                      <tr><td colSpan="6" className="empty-row">No matching orders found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === "Pipelines" && (
            <section className="panel table-panel">
              <div className="panel-heading">
                <div><h3>Pipeline history</h3><p>CSV ingestion execution records</p></div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr><th>RUN ID</th><th>FILE</th><th>TOTAL</th><th>INSERTED</th><th>REJECTED</th><th>DUPLICATES</th><th>EXECUTED</th></tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr key={run.id}>
                        <td className="order-id">#{run.id}</td>
                        <td>{run.filename}</td>
                        <td>{run.total_records}</td>
                        <td>{run.inserted_records}</td>
                        <td>{run.rejected_records}</td>
                        <td>{run.duplicate_records}</td>
                        <td>{run.executed_at}</td>
                      </tr>
                    ))}
                    {runs.length === 0 && <tr><td colSpan="7" className="empty-row">No pipeline runs yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === "Rejected Data" && (
            <section className="panel table-panel">
              <div className="panel-heading">
                <div><h3>Rejected records</h3><p>Records that failed data validation</p></div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>REJECTION ID</th><th>RUN ID</th><th>RAW DATA</th><th>REASON</th></tr></thead>
                  <tbody>
                    {rejections.map((item) => (
                      <tr key={item.id}>
                        <td className="order-id">#{item.id}</td>
                        <td>#{item.run_id}</td>
                        <td className="raw-data">{item.raw_data}</td>
                        <td><span className="status-pill rejected">{item.reason}</span></td>
                      </tr>
                    ))}
                    {rejections.length === 0 && <tr><td colSpan="4" className="empty-row">No rejected records.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <footer className="footer">
            <span>DataPulse © 2026</span>
            <span><span className="footer-dot" /> All systems monitored</span>
            <span>Built for reliable data processing</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
