import { useState, useEffect, useRef, useCallback } from "react";
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ScatterChart, Scatter, Cell, PieChart, Pie } from "recharts";

// ─── SIMULATED DATA ENGINE ──────────────────────────────────────────────────

const USERS = [
  { id: "U001", name: "Arjun Sharma", role: "Senior Analyst", dept: "Risk", avatar: "AS", baseRisk: 12 },
  { id: "U002", name: "Priya Nair", role: "Database Admin", dept: "IT", avatar: "PN", baseRisk: 45 },
  { id: "U003", name: "Karan Mehta", role: "Branch Manager", dept: "Operations", avatar: "KM", baseRisk: 28 },
  { id: "U004", name: "Deepa Iyer", role: "Treasury Analyst", dept: "Finance", avatar: "DI", baseRisk: 67 },
  { id: "U005", name: "Rahul Verma", role: "Compliance Officer", dept: "Legal", avatar: "RV", baseRisk: 19 },
  { id: "U006", name: "Sneha Pillai", role: "IT Support", dept: "IT", avatar: "SP", baseRisk: 82 },
  { id: "U007", name: "Aditya Bose", role: "Loan Officer", dept: "Retail", avatar: "AB", baseRisk: 34 },
  { id: "U008", name: "Meera Reddy", role: "Auditor", dept: "Audit", avatar: "MR", baseRisk: 56 },
];

const ALERT_TEMPLATES = [
  { type: "CRITICAL", icon: "🔴", msg: "HONEYTOKEN ACCESSED", sub: "Fake customer record 'TK-PHANTOM-001' accessed", user: "U006" },
  { type: "HIGH", icon: "🟠", msg: "Bulk data export detected", sub: "42,000 records downloaded in 3 minutes", user: "U002" },
  { type: "HIGH", icon: "🟠", msg: "Off-hours privileged login", sub: "Admin login at 02:34 AM from unknown device", user: "U004" },
  { type: "HIGH", icon: "🟠", msg: "Abnormal transaction value", sub: "₹94,75,000 transfer flagged — 18× user baseline", user: "U003" },
  { type: "MEDIUM", icon: "🟡", msg: "Repeated failed auth attempts", sub: "7 failed logins in 4 minutes from 192.168.1.44", user: "U007" },
  { type: "MEDIUM", icon: "🟡", msg: "Unusual geo-location access", sub: "Login from Singapore — user normally logs in from Chennai", user: "U001" },
  { type: "MEDIUM", icon: "🟡", msg: "Sensitive table query spike", sub: "CUSTOMER_MASTER table accessed 230 times in 1 hour", user: "U008" },
  { type: "LOW", icon: "🟢", msg: "Password changed after 180 days", sub: "Credential rotation outside normal cycle", user: "U005" },
];

const genRiskHistory = () => {
  const now = Date.now();
  return Array.from({ length: 24 }, (_, i) => ({
    time: new Date(now - (23 - i) * 3600000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    critical: Math.floor(Math.random() * 4),
    high: Math.floor(Math.random() * 8 + 1),
    medium: Math.floor(Math.random() * 12 + 2),
    low: Math.floor(Math.random() * 6),
  }));
};

const genTransactions = () =>
  Array.from({ length: 14 }, (_, i) => ({
    day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
    normal: Math.floor(Math.random() * 800 + 400),
    flagged: Math.floor(Math.random() * 40 + 2),
    blocked: Math.floor(Math.random() * 10),
  }));

const genHeatmap = () =>
  Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: 24 }, (_, hr) => ({
      day,
      hr,
      val: Math.random() < 0.15 ? Math.floor(Math.random() * 90 + 30) : Math.floor(Math.random() * 20),
    }))
  );

const genActivityLog = () => {
  const actions = ["LOGIN", "QUERY", "DOWNLOAD", "UPLOAD", "DELETE", "EXPORT", "VIEW", "MODIFY"];
  const tables = ["CUSTOMER_MASTER", "TRANSACTION_LOG", "LOAN_ACCOUNTS", "AUDIT_TRAIL", "CONFIG_MGMT", "TK-PHANTOM-001"];
  const now = Date.now();
  return Array.from({ length: 20 }, (_, i) => {
    const user = USERS[Math.floor(Math.random() * USERS.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const table = tables[Math.floor(Math.random() * tables.length)];
    const risk = table === "TK-PHANTOM-001" ? 95 : Math.floor(Math.random() * 100);
    return {
      id: `LOG-${1000 + i}`,
      ts: new Date(now - i * Math.floor(Math.random() * 600000)).toLocaleTimeString("en-IN"),
      user: user.name,
      uid: user.id,
      action,
      resource: table,
      ip: `192.168.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 255)}`,
      risk,
      honeytoken: table === "TK-PHANTOM-001",
    };
  }).sort((a, b) => b.id.localeCompare(a.id));
};

const RADAR_DATA = [
  { axis: "Login Patterns", U002: 78, U004: 91, U006: 85 },
  { axis: "Tx Behavior", U002: 55, U004: 82, U006: 40 },
  { axis: "Data Access", U002: 90, U004: 70, U006: 95 },
  { axis: "Time Anomaly", U002: 65, U004: 88, U006: 60 },
  { axis: "Geo Deviation", U002: 45, U004: 72, U006: 30 },
  { axis: "Privilege Use", U002: 80, U004: 60, U006: 88 },
];

const HONEYTOKEN_RECORDS = [
  { id: "TK-PHANTOM-001", type: "Customer Record", planted: "2025-01-10", status: "TRIGGERED", user: "Sneha Pillai", ts: "02:17 AM", risk: 100 },
  { id: "TK-LOAN-SYN-04", type: "Loan Agreement", planted: "2025-01-08", status: "INTACT", user: "—", ts: "—", risk: 0 },
  { id: "TK-VAULT-KEY-07", type: "Encryption Key", planted: "2025-01-05", status: "INTACT", user: "—", ts: "—", risk: 0 },
  { id: "TK-AUDIT-ACC-09", type: "Audit Bypass Token", planted: "2024-12-28", status: "TRIGGERED", user: "Deepa Iyer", ts: "11:52 PM", risk: 95 },
  { id: "TK-MASTER-CFG-02", type: "Config File", planted: "2025-01-12", status: "INTACT", user: "—", ts: "—", risk: 0 },
];

const ML_FEATURES = [
  { feature: "Login Hour Deviation", importance: 0.87 },
  { feature: "Transaction Amount Z-score", importance: 0.82 },
  { feature: "Download Volume Spike", importance: 0.76 },
  { feature: "Failed Auth Frequency", importance: 0.71 },
  { feature: "Geo-IP Distance", importance: 0.68 },
  { feature: "Table Access Frequency", importance: 0.64 },
  { feature: "Session Duration Anomaly", importance: 0.59 },
  { feature: "Privilege Escalation Events", importance: 0.53 },
];

// ─── RISK BADGE ──────────────────────────────────────────────────────────────
const RiskBadge = ({ score }) => {
  const level = score >= 80 ? "CRITICAL" : score >= 60 ? "HIGH" : score >= 35 ? "MEDIUM" : "LOW";
  const colors = { CRITICAL: "#ff2d55", HIGH: "#ff6b00", MEDIUM: "#f5c518", LOW: "#34c759" };
  return (
    <span style={{ background: colors[level] + "22", color: colors[level], border: `1px solid ${colors[level]}44`, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 700, fontFamily: "monospace", letterSpacing: 1 }}>
      {level}
    </span>
  );
};

// ─── ANIMATED SCORE RING ─────────────────────────────────────────────────────
const ScoreRing = ({ score, size = 80, label }) => {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const progress = (score / 100) * circ;
  const color = score >= 80 ? "#ff2d55" : score >= 60 ? "#ff6b00" : score >= 35 ? "#f5c518" : "#34c759";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ffffff15" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={`${progress} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.8s ease" }} />
        <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
          fill={color} fontSize={size < 70 ? 14 : 18} fontWeight={700} fontFamily="monospace"
          style={{ transform: `rotate(90deg) translateX(0)`, transformOrigin: `${size / 2}px ${size / 2}px` }}>
          {score}
        </text>
      </svg>
      {label && <div style={{ fontSize: 11, color: "#888", textAlign: "center", maxWidth: size }}>{label}</div>}
    </div>
  );
};

// ─── STAT CARD ───────────────────────────────────────────────────────────────
const StatCard = ({ label, value, sub, color = "#4a9eff", icon }) => (
  <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: "14px 18px", flex: 1, minWidth: 120 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <div style={{ fontSize: 11, color: "#888", letterSpacing: 1, marginBottom: 6, textTransform: "uppercase" }}>{label}</div>
        <div style={{ fontSize: 28, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
        {sub && <div style={{ fontSize: 11, color: "#555", marginTop: 4 }}>{sub}</div>}
      </div>
      {icon && <div style={{ fontSize: 24, opacity: 0.6 }}>{icon}</div>}
    </div>
  </div>
);

// ─── HEATMAP ────────────────────────────────────────────────────────────────
const Heatmap = ({ data }) => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hours = Array.from({ length: 24 }, (_, i) => i);
  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ display: "flex", gap: 2, marginBottom: 4, paddingLeft: 32 }}>
        {hours.filter((_, i) => i % 3 === 0).map(h => (
          <div key={h} style={{ width: 60, fontSize: 9, color: "#555", textAlign: "center" }}>{h}:00</div>
        ))}
      </div>
      {data.map((row, d) => (
        <div key={d} style={{ display: "flex", alignItems: "center", gap: 2, marginBottom: 2 }}>
          <div style={{ width: 28, fontSize: 10, color: "#666" }}>{days[d]}</div>
          {row.map(({ hr, val }) => {
            const intensity = Math.min(val / 100, 1);
            const r = Math.floor(255 * intensity);
            const g = Math.floor(45 * (1 - intensity) + 255 * (intensity < 0.5 ? intensity * 2 : 0));
            const b = Math.floor(85 * (1 - intensity));
            return (
              <div key={hr} title={`${days[d]} ${hr}:00 — Risk: ${val}`}
                style={{ width: 20, height: 14, borderRadius: 2, background: val < 5 ? "#0d1117" : `rgb(${r},${g},${b})`, border: "1px solid #1e293b", cursor: "pointer", opacity: 0.85 }} />
            );
          })}
        </div>
      ))}
      <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6, paddingLeft: 32 }}>
        <div style={{ fontSize: 10, color: "#555" }}>Low</div>
        {[0.1, 0.3, 0.5, 0.7, 0.9].map(v => (
          <div key={v} style={{ width: 14, height: 10, borderRadius: 2, background: `rgb(${Math.floor(255 * v)},${Math.floor(45 * (1 - v))},${Math.floor(85 * (1 - v))})` }} />
        ))}
        <div style={{ fontSize: 10, color: "#555" }}>Critical</div>
      </div>
    </div>
  );
};

// ─── ML ISOLATION FOREST SIMULATOR ──────────────────────────────────────────
const runIsolationForest = (activity) => {
  const hourScore = activity.hour < 6 || activity.hour > 21 ? 80 : 10;
  const txScore = activity.txAmount > 5000000 ? 75 : activity.txAmount > 1000000 ? 40 : 5;
  const dlScore = activity.downloads > 1000 ? 85 : activity.downloads > 100 ? 35 : 5;
  const failScore = activity.failedLogins > 5 ? 70 : activity.failedLogins > 2 ? 30 : 5;
  const geoScore = activity.geoAnomaly ? 65 : 5;
  const composite = (hourScore * 0.25 + txScore * 0.25 + dlScore * 0.2 + failScore * 0.2 + geoScore * 0.1);
  const score = Math.min(Math.floor(composite + Math.random() * 8), 100);
  return { score, anomaly: score > 50, level: score >= 80 ? "HIGH" : score >= 50 ? "MEDIUM" : "LOW" };
};

// ─── PAGES ───────────────────────────────────────────────────────────────────

const DashboardPage = ({ alerts, riskHistory, transactions, heatmap, activityLog }) => {
  const criticalCount = alerts.filter(a => a.type === "CRITICAL").length;
  const highCount = alerts.filter(a => a.type === "HIGH").length;
  const blockedUsers = 2;
  const riskScore = 74;

  const pieData = [
    { name: "Critical", value: criticalCount, color: "#ff2d55" },
    { name: "High", value: highCount, color: "#ff6b00" },
    { name: "Medium", value: alerts.filter(a => a.type === "MEDIUM").length, color: "#f5c518" },
    { name: "Low", value: alerts.filter(a => a.type === "LOW").length, color: "#34c759" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* KPI Row */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <StatCard label="Active Threats" value={criticalCount + highCount} sub="+3 last hour" color="#ff2d55" icon="🔴" />
        <StatCard label="Monitored Users" value="247" sub="8 flagged today" color="#4a9eff" icon="👥" />
        <StatCard label="Transactions Scanned" value="12,847" sub="Today" color="#34c759" icon="📊" />
        <StatCard label="Auto-Blocked" value={blockedUsers} sub="Pending review" color="#ff6b00" icon="🚫" />
        <StatCard label="Honeytokens" value="5" sub="2 triggered" color="#a855f7" icon="🪤" />
        <StatCard label="System Risk Score" value={riskScore} sub="HIGH — escalating" color="#ff6b00" icon="⚠️" />
      </div>

      {/* Alert Stream + Pie */}
      <div style={{ display: "flex", gap: 16 }}>
        {/* Live Alert Feed */}
        <div style={{ flex: 2, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>🔔 Live Alert Stream</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#34c759", animation: "pulse 1.5s infinite" }} />
              <span style={{ fontSize: 11, color: "#34c759" }}>LIVE</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto" }}>
            {alerts.map((a, i) => (
              <div key={i} style={{
                background: a.type === "CRITICAL" ? "#ff2d5508" : a.type === "HIGH" ? "#ff6b0008" : "#0d1117",
                border: `1px solid ${a.type === "CRITICAL" ? "#ff2d5533" : a.type === "HIGH" ? "#ff6b0033" : "#1e293b"}`,
                borderRadius: 8, padding: "10px 14px", display: "flex", gap: 10, alignItems: "flex-start"
              }}>
                <span style={{ fontSize: 16 }}>{a.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{a.msg}</span>
                    <RiskBadge score={a.type === "CRITICAL" ? 95 : a.type === "HIGH" ? 75 : a.type === "MEDIUM" ? 50 : 20} />
                  </div>
                  <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{a.sub}</div>
                  <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>User: {USERS.find(u => u.id === a.user)?.name} • {new Date().toLocaleTimeString("en-IN")}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pie + Rings */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 8 }}>Alert Distribution</div>
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} dataKey="value" paddingAngle={3}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8 }} itemStyle={{ color: "#e2e8f0" }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
              {pieData.map((d, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#888" }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color }} />
                  {d.name}: {d.value}
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Top Risk Users</div>
            <div style={{ display: "flex", justifyContent: "space-around" }}>
              {USERS.filter(u => u.baseRisk > 50).slice(0, 3).map(u => (
                <ScoreRing key={u.id} score={u.baseRisk} size={62} label={u.name.split(" ")[0]} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Risk Timeline */}
      <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>24-Hour Risk Timeline</div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={riskHistory}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" tick={{ fill: "#555", fontSize: 10 }} interval={3} />
            <YAxis tick={{ fill: "#555", fontSize: 10 }} />
            <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8 }} itemStyle={{ color: "#e2e8f0" }} />
            <Area type="monotone" dataKey="critical" stackId="1" stroke="#ff2d55" fill="#ff2d5520" name="Critical" />
            <Area type="monotone" dataKey="high" stackId="1" stroke="#ff6b00" fill="#ff6b0020" name="High" />
            <Area type="monotone" dataKey="medium" stackId="1" stroke="#f5c518" fill="#f5c51820" name="Medium" />
            <Area type="monotone" dataKey="low" stackId="1" stroke="#34c759" fill="#34c75920" name="Low" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Transaction Chart + Heatmap */}
      <div style={{ display: "flex", gap: 16 }}>
        <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Transaction Analysis (14 Days)</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={transactions}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" tick={{ fill: "#555", fontSize: 10 }} />
              <YAxis tick={{ fill: "#555", fontSize: 10 }} />
              <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8 }} itemStyle={{ color: "#e2e8f0" }} />
              <Bar dataKey="normal" fill="#4a9eff" name="Normal" radius={[2, 2, 0, 0]} />
              <Bar dataKey="flagged" fill="#ff6b00" name="Flagged" radius={[2, 2, 0, 0]} />
              <Bar dataKey="blocked" fill="#ff2d55" name="Blocked" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Activity Risk Heatmap (Week × Hour)</div>
          <Heatmap data={heatmap} />
        </div>
      </div>

      {/* Activity Log Table */}
      <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Recent Activity Log</div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1e293b" }}>
                {["Log ID", "Time", "User", "Action", "Resource", "IP Address", "Risk"].map(h => (
                  <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#555", fontWeight: 500, letterSpacing: 1, fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activityLog.slice(0, 8).map((row, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #0f172a", background: row.honeytoken ? "#ff2d5508" : "transparent" }}>
                  <td style={{ padding: "8px 12px", color: "#4a9eff", fontFamily: "monospace" }}>{row.id}</td>
                  <td style={{ padding: "8px 12px", color: "#888" }}>{row.ts}</td>
                  <td style={{ padding: "8px 12px", color: "#e2e8f0" }}>{row.user}</td>
                  <td style={{ padding: "8px 12px" }}>
                    <span style={{ background: "#1e293b", borderRadius: 4, padding: "2px 6px", color: "#94a3b8", fontFamily: "monospace", fontSize: 11 }}>{row.action}</span>
                  </td>
                  <td style={{ padding: "8px 12px", color: row.honeytoken ? "#ff2d55" : "#94a3b8", fontFamily: "monospace", fontSize: 11 }}>
                    {row.honeytoken && "🪤 "}{row.resource}
                  </td>
                  <td style={{ padding: "8px 12px", color: "#555", fontFamily: "monospace" }}>{row.ip}</td>
                  <td style={{ padding: "8px 12px" }}><RiskBadge score={row.risk} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ─── USERS PAGE ──────────────────────────────────────────────────────────────
const UsersPage = () => {
  const [selected, setSelected] = useState(null);
  const [mlResult, setMlResult] = useState(null);
  const [simInput, setSimInput] = useState({ hour: 14, txAmount: 50000, downloads: 10, failedLogins: 0, geoAnomaly: false });

  const runSim = () => {
    const result = runIsolationForest(simInput);
    setMlResult(result);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* User Risk Table */}
      <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>User Risk Registry</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {USERS.map(u => (
            <div key={u.id} onClick={() => setSelected(selected?.id === u.id ? null : u)}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: selected?.id === u.id ? "#1e293b" : "#080c12", border: `1px solid ${selected?.id === u.id ? "#4a9eff44" : "#1e293b"}`, borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: u.baseRisk >= 60 ? "#ff2d5520" : "#4a9eff20", display: "flex", alignItems: "center", justifyContent: "center", color: u.baseRisk >= 60 ? "#ff2d55" : "#4a9eff", fontWeight: 700, fontSize: 13, border: `1px solid ${u.baseRisk >= 60 ? "#ff2d5544" : "#4a9eff44"}` }}>
                {u.avatar}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{u.name}</div>
                <div style={{ fontSize: 11, color: "#555" }}>{u.role} · {u.dept}</div>
              </div>
              <div style={{ width: 120 }}>
                <div style={{ height: 4, background: "#1e293b", borderRadius: 2 }}>
                  <div style={{ height: "100%", width: `${u.baseRisk}%`, background: u.baseRisk >= 60 ? "#ff2d55" : u.baseRisk >= 35 ? "#ff6b00" : "#34c759", borderRadius: 2, transition: "width 0.5s" }} />
                </div>
              </div>
              <ScoreRing score={u.baseRisk} size={52} />
              <RiskBadge score={u.baseRisk} />
              {u.baseRisk >= 60 && (
                <button style={{ background: "#ff2d5515", border: "1px solid #ff2d5533", borderRadius: 6, padding: "4px 10px", color: "#ff2d55", fontSize: 11, cursor: "pointer" }}>Block</button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Behavior Radar */}
      <div style={{ display: "flex", gap: 16 }}>
        <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Behavioral Deviation Radar — Top 3 Risk Users</div>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={RADAR_DATA}>
              <PolarGrid stroke="#1e293b" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: "#888", fontSize: 11 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#555", fontSize: 9 }} />
              <Radar name="Priya Nair" dataKey="U002" stroke="#ff6b00" fill="#ff6b00" fillOpacity={0.15} />
              <Radar name="Deepa Iyer" dataKey="U004" stroke="#ff2d55" fill="#ff2d55" fillOpacity={0.15} />
              <Radar name="Sneha Pillai" dataKey="U006" stroke="#a855f7" fill="#a855f7" fillOpacity={0.15} />
              <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8 }} itemStyle={{ color: "#e2e8f0" }} />
            </RadarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 8 }}>
            {[["Priya Nair", "#ff6b00"], ["Deepa Iyer", "#ff2d55"], ["Sneha Pillai", "#a855f7"]].map(([n, c]) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#888" }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />{n}
              </div>
            ))}
          </div>
        </div>

        {/* ML Simulator */}
        <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>🧠 Isolation Forest Simulator</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { key: "hour", label: "Login Hour (0–23)", min: 0, max: 23 },
              { key: "txAmount", label: "Transaction Amount (₹)", min: 0, max: 10000000 },
              { key: "downloads", label: "Files Downloaded", min: 0, max: 5000 },
              { key: "failedLogins", label: "Failed Logins", min: 0, max: 20 },
            ].map(({ key, label, min, max }) => (
              <div key={key}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: "#888" }}>{label}</span>
                  <span style={{ fontSize: 11, color: "#4a9eff", fontFamily: "monospace" }}>
                    {key === "txAmount" ? `₹${simInput[key].toLocaleString("en-IN")}` : simInput[key]}
                  </span>
                </div>
                <input type="range" min={min} max={max} value={simInput[key]}
                  onChange={e => setSimInput(p => ({ ...p, [key]: Number(e.target.value) }))}
                  style={{ width: "100%", accentColor: "#4a9eff" }} />
              </div>
            ))}
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#888", cursor: "pointer" }}>
              <input type="checkbox" checked={simInput.geoAnomaly} onChange={e => setSimInput(p => ({ ...p, geoAnomaly: e.target.checked }))} style={{ accentColor: "#4a9eff" }} />
              Geo-location anomaly detected
            </label>
            <button onClick={runSim} style={{ background: "linear-gradient(135deg, #4a9eff20, #a855f720)", border: "1px solid #4a9eff44", borderRadius: 8, padding: "10px 0", color: "#4a9eff", fontWeight: 600, fontSize: 13, cursor: "pointer", width: "100%" }}>
              Run ML Analysis →
            </button>
            {mlResult && (
              <div style={{ background: mlResult.score >= 80 ? "#ff2d5510" : mlResult.score >= 50 ? "#ff6b0010" : "#34c75910", border: `1px solid ${mlResult.score >= 80 ? "#ff2d5533" : mlResult.score >= 50 ? "#ff6b0033" : "#34c75933"}`, borderRadius: 8, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>Isolation Forest Output</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: mlResult.score >= 80 ? "#ff2d55" : mlResult.score >= 50 ? "#ff6b00" : "#34c759", fontFamily: "monospace" }}>Risk Score: {mlResult.score}</div>
                    <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>Anomaly: {mlResult.anomaly ? "✅ DETECTED" : "❌ None"} · Level: {mlResult.level}</div>
                  </div>
                  <ScoreRing score={mlResult.score} size={72} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── HONEYTOKENS PAGE ─────────────────────────────────────────────────────────
const HoneytokensPage = () => {
  const [triggered, setTriggered] = useState(null);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ background: "#0d1117", border: "1px solid #a855f733", borderRadius: 10, padding: 16 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 16 }}>
          <div style={{ fontSize: 32 }}>🪤</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#a855f7" }}>Honeytoken Deception System</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>Fake sensitive records planted across banking databases. Any access is an immediate indicator of insider threat or data exfiltration. Triggers a HIGH-priority alert and auto-locks the session.</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {HONEYTOKEN_RECORDS.map((ht, i) => (
            <div key={i} onClick={() => setTriggered(triggered === i ? null : i)} style={{ background: ht.status === "TRIGGERED" ? "#ff2d5508" : "#080c12", border: `1px solid ${ht.status === "TRIGGERED" ? "#ff2d5533" : "#1e293b"}`, borderRadius: 8, padding: "14px 18px", cursor: "pointer" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ fontSize: 20 }}>{ht.status === "TRIGGERED" ? "🔴" : "🟢"}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", fontFamily: "monospace" }}>{ht.id}</div>
                    <div style={{ fontSize: 11, color: "#888" }}>{ht.type} · Planted: {ht.planted}</div>
                  </div>
                </div>
                <span style={{ background: ht.status === "TRIGGERED" ? "#ff2d5520" : "#34c75920", color: ht.status === "TRIGGERED" ? "#ff2d55" : "#34c759", border: `1px solid ${ht.status === "TRIGGERED" ? "#ff2d5544" : "#34c75944"}`, borderRadius: 4, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>
                  {ht.status}
                </span>
              </div>
              {triggered === i && ht.status === "TRIGGERED" && (
                <div style={{ marginTop: 12, padding: 12, background: "#ff2d5510", borderRadius: 6, border: "1px solid #ff2d5522" }}>
                  <div style={{ fontSize: 12, color: "#ff2d55", fontWeight: 600, marginBottom: 6 }}>⚠ Incident Report</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: 11, color: "#888" }}>
                    <div>Accessed by: <span style={{ color: "#e2e8f0" }}>{ht.user}</span></div>
                    <div>Access time: <span style={{ color: "#e2e8f0" }}>{ht.ts}</span></div>
                    <div>Risk score: <span style={{ color: "#ff2d55", fontWeight: 700 }}>{ht.risk}/100</span></div>
                    <div>Action: <span style={{ color: "#ff6b00" }}>Session terminated, user flagged</span></div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Honeytoken Architecture</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {[
            { title: "Plant Phase", desc: "Fake records seeded in production DBs with realistic PII/financial data", icon: "🌱", color: "#34c759" },
            { title: "Monitor Phase", desc: "DB audit triggers fire on any SELECT/UPDATE/DELETE to honeytokens", icon: "👁️", color: "#4a9eff" },
            { title: "Detection Phase", desc: "UEBA engine correlates access with user behavior baseline", icon: "🧠", color: "#a855f7" },
            { title: "Response Phase", desc: "Auto-block, alert SOC, log forensic evidence, notify management", icon: "🚨", color: "#ff2d55" },
          ].map((step, i) => (
            <div key={i} style={{ flex: 1, minWidth: 140, background: "#080c12", border: `1px solid ${step.color}22`, borderRadius: 8, padding: "14px 16px" }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{step.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: step.color, marginBottom: 4 }}>{step.title}</div>
              <div style={{ fontSize: 11, color: "#666", lineHeight: 1.5 }}>{step.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── ML ENGINE PAGE ──────────────────────────────────────────────────────────
const MLEnginePage = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    <div style={{ display: "flex", gap: 16 }}>
      <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Isolation Forest — Feature Importance</div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={ML_FEATURES} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis type="number" domain={[0, 1]} tick={{ fill: "#555", fontSize: 10 }} />
            <YAxis dataKey="feature" type="category" tick={{ fill: "#888", fontSize: 10 }} width={160} />
            <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8 }} itemStyle={{ color: "#e2e8f0" }} formatter={(v) => [v.toFixed(2), "Importance"]} />
            <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
              {ML_FEATURES.map((entry, i) => (
                <Cell key={i} fill={entry.importance > 0.75 ? "#ff2d55" : entry.importance > 0.6 ? "#ff6b00" : "#4a9eff"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ flex: 1, background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>ML Pipeline Architecture</div>
        {[
          { step: "01", title: "Data Ingestion", desc: "Activity logs, login events, transaction streams via REST API", color: "#4a9eff" },
          { step: "02", title: "Feature Engineering", desc: "Timestamp normalization, behavioral baseline computation, Z-score calculation", color: "#a855f7" },
          { step: "03", title: "Isolation Forest", desc: "Unsupervised anomaly detection — contamination=0.05, n_estimators=100", color: "#f5c518" },
          { step: "04", title: "Risk Scoring", desc: "Composite score: weighted features → 0–100 risk band assignment", color: "#ff6b00" },
          { step: "05", title: "Alert Generation", desc: "Threshold-based alert dispatch with SOC notification and auto-response", color: "#ff2d55" },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", gap: 12, marginBottom: 12, alignItems: "flex-start" }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: s.color + "20", border: `1px solid ${s.color}44`, display: "flex", alignItems: "center", justifyContent: "center", color: s.color, fontSize: 11, fontWeight: 700, fontFamily: "monospace", flexShrink: 0 }}>{s.step}</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{s.title}</div>
              <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{s.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>

    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Model Performance Metrics</div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {[
          { label: "Precision", value: "94.2%", color: "#34c759" },
          { label: "Recall", value: "91.7%", color: "#4a9eff" },
          { label: "F1 Score", value: "0.929", color: "#a855f7" },
          { label: "False Positive Rate", value: "3.1%", color: "#f5c518" },
          { label: "Detection Latency", value: "< 2s", color: "#ff6b00" },
          { label: "Training Dataset", value: "500K events", color: "#888" },
        ].map((m, i) => (
          <div key={i} style={{ flex: 1, minWidth: 100, background: "#080c12", border: "1px solid #1e293b", borderRadius: 8, padding: "12px 16px" }}>
            <div style={{ fontSize: 11, color: "#555", marginBottom: 4 }}>{m.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: m.color, fontFamily: "monospace" }}>{m.value}</div>
          </div>
        ))}
      </div>
    </div>

    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>UEBA Behavioral Baselines</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {[
          { label: "Normal Login Window", value: "08:00 – 20:00 IST", desc: "±1 std dev from user baseline" },
          { label: "Max Transaction Baseline", value: "₹2,50,000", desc: "Individual user 90th percentile" },
          { label: "Download Threshold", value: "500 records/session", desc: "Statistical upper control limit" },
          { label: "Failed Login Tolerance", value: "3 attempts", desc: "Before MEDIUM alert triggers" },
          { label: "Geo Deviation Threshold", value: "> 500 km", desc: "From user's usual login region" },
          { label: "Session Duration Limit", value: "4 hours", desc: "Extended sessions flagged for review" },
        ].map((b, i) => (
          <div key={i} style={{ background: "#080c12", border: "1px solid #1e293b", borderRadius: 8, padding: "10px 14px" }}>
            <div style={{ fontSize: 11, color: "#555", marginBottom: 2 }}>{b.label}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#4a9eff", fontFamily: "monospace" }}>{b.value}</div>
            <div style={{ fontSize: 10, color: "#444", marginTop: 2 }}>{b.desc}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ─── ARCHITECTURE PAGE ────────────────────────────────────────────────────────
const ArchitecturePage = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Tech Stack & Architecture</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        {[
          { layer: "Frontend", icon: "⚛️", tech: ["React.js", "Recharts", "Tailwind CSS", "WebSocket Client"], color: "#4a9eff" },
          { layer: "Backend API", icon: "☕", tech: ["Spring Boot (Java)", "REST APIs", "JWT Auth", "WebSocket Server"], color: "#f5c518" },
          { layer: "ML Service", icon: "🧠", tech: ["Python + FastAPI", "Isolation Forest", "Scikit-learn", "Pandas"], color: "#a855f7" },
          { layer: "Database", icon: "🗄️", tech: ["MySQL 8.0", "Users, Logs, Alerts", "Transactions", "Honeytokens"], color: "#34c759" },
          { layer: "Monitoring", icon: "📊", tech: ["ELK Stack (sim.)", "Elasticsearch", "Logstash", "Kibana"], color: "#ff6b00" },
          { layer: "DevOps", icon: "🐳", tech: ["Docker Compose", "NGINX Proxy", "GitHub Actions CI", "Prometheus"], color: "#888" },
        ].map((s, i) => (
          <div key={i} style={{ background: "#080c12", border: `1px solid ${s.color}22`, borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: s.color, marginBottom: 8 }}>{s.layer}</div>
            {s.tech.map((t, j) => (
              <div key={j} style={{ fontSize: 11, color: "#666", marginBottom: 3, display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: s.color, opacity: 0.6 }} />{t}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>

    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Database Schema</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {[
          { table: "users", cols: ["id PK", "username", "role", "department", "status", "risk_score", "last_login", "blocked_at"] },
          { table: "activity_logs", cols: ["id PK", "user_id FK", "action_type", "resource", "ip_address", "timestamp", "session_id"] },
          { table: "transactions", cols: ["id PK", "user_id FK", "amount", "type", "beneficiary", "channel", "flagged", "timestamp"] },
          { table: "alerts", cols: ["id PK", "user_id FK", "alert_type", "risk_level", "message", "resolved", "created_at"] },
          { table: "risk_scores", cols: ["id PK", "user_id FK", "score", "ml_output", "anomaly_flags", "computed_at"] },
          { table: "honeytokens", cols: ["id PK", "token_id", "resource_name", "type", "triggered", "accessed_by", "access_ts"] },
        ].map((t, i) => (
          <div key={i} style={{ background: "#080c12", border: "1px solid #1e293b", borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#4a9eff", fontFamily: "monospace", marginBottom: 8, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>📋 {t.table}</div>
            {t.cols.map((c, j) => (
              <div key={j} style={{ fontSize: 11, color: c.includes("PK") ? "#f5c518" : c.includes("FK") ? "#a855f7" : "#555", fontFamily: "monospace", marginBottom: 3 }}>{c}</div>
            ))}
          </div>
        ))}
      </div>
    </div>

    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Project Folder Structure</div>
      <pre style={{ color: "#4a9eff", fontFamily: "monospace", fontSize: 12, lineHeight: 1.7, background: "#080c12", padding: 16, borderRadius: 8, border: "1px solid #1e293b", overflow: "auto" }}>
{`bankguard-ai/
├── 📁 frontend/               (React.js + Tailwind)
│   ├── src/
│   │   ├── pages/Dashboard.jsx
│   │   ├── pages/Users.jsx
│   │   ├── pages/Alerts.jsx
│   │   ├── pages/Honeytokens.jsx
│   │   ├── pages/MLEngine.jsx
│   │   ├── components/ScoreRing.jsx
│   │   ├── components/RiskBadge.jsx
│   │   └── services/api.js
│   └── Dockerfile
│
├── 📁 backend/                (Spring Boot)
│   ├── src/main/java/
│   │   ├── controllers/
│   │   │   ├── ActivityController.java
│   │   │   ├── AlertController.java
│   │   │   └── UserController.java
│   │   ├── services/
│   │   │   ├── UEBAService.java
│   │   │   ├── HoneytokenService.java
│   │   │   └── RiskScoreService.java
│   │   ├── models/
│   │   │   ├── User.java
│   │   │   ├── ActivityLog.java
│   │   │   └── Alert.java
│   │   └── repositories/
│   └── Dockerfile
│
├── 📁 ml-service/             (Python + FastAPI)
│   ├── main.py
│   ├── models/
│   │   ├── isolation_forest.pkl
│   │   └── feature_scaler.pkl
│   ├── services/
│   │   ├── anomaly_detector.py
│   │   ├── feature_extractor.py
│   │   └── risk_scorer.py
│   ├── data/
│   │   └── sample_dataset.csv
│   └── Dockerfile
│
├── 📁 database/
│   ├── schema.sql
│   ├── seed_data.sql
│   └── migrations/
│
├── 📁 docker/
│   └── docker-compose.yml
│
└── README.md`}
      </pre>
    </div>

    <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 10, padding: 20 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>REST API Endpoints</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[
          { method: "POST", path: "/api/v1/activity/ingest", desc: "Ingest user activity event" },
          { method: "POST", path: "/api/v1/ml/detect-anomaly", desc: "Run Isolation Forest on activity payload" },
          { method: "GET", path: "/api/v1/alerts", desc: "Get all alerts with pagination" },
          { method: "GET", path: "/api/v1/users/{id}/risk-score", desc: "Get computed risk score for user" },
          { method: "GET", path: "/api/v1/dashboard/analytics", desc: "Aggregated dashboard metrics" },
          { method: "POST", path: "/api/v1/honeytokens/trigger", desc: "Log honeytoken access event" },
          { method: "PUT", path: "/api/v1/users/{id}/block", desc: "Auto-block flagged user" },
          { method: "GET", path: "/ws/alerts", desc: "WebSocket — real-time alert stream" },
        ].map((api, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 12px", background: "#080c12", borderRadius: 6, border: "1px solid #1e293b" }}>
            <span style={{ background: api.method === "GET" ? "#34c75920" : api.method === "POST" ? "#4a9eff20" : "#f5c51820", color: api.method === "GET" ? "#34c759" : api.method === "POST" ? "#4a9eff" : "#f5c518", border: `1px solid ${api.method === "GET" ? "#34c75944" : api.method === "POST" ? "#4a9eff44" : "#f5c51844"}`, borderRadius: 4, padding: "2px 8px", fontSize: 10, fontWeight: 700, fontFamily: "monospace", minWidth: 40, textAlign: "center" }}>{api.method}</span>
            <span style={{ fontSize: 12, color: "#a855f7", fontFamily: "monospace", flex: 1 }}>{api.path}</span>
            <span style={{ fontSize: 11, color: "#555" }}>{api.desc}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function BankGuardAI() {
  const [page, setPage] = useState("dashboard");
  const [alerts, setAlerts] = useState([...ALERT_TEMPLATES]);
  const [riskHistory] = useState(genRiskHistory());
  const [transactions] = useState(genTransactions());
  const [heatmap] = useState(genHeatmap());
  const [activityLog, setActivityLog] = useState(genActivityLog());
  const [ticker, setTicker] = useState(0);
  const [newAlert, setNewAlert] = useState(null);

  // Simulate live alert stream
  useEffect(() => {
    const iv = setInterval(() => {
      const random = ALERT_TEMPLATES[Math.floor(Math.random() * ALERT_TEMPLATES.length)];
      const fresh = { ...random, _id: Date.now() };
      setNewAlert(fresh);
      setAlerts(prev => [fresh, ...prev.slice(0, 15)]);
      setActivityLog(genActivityLog());
      setTicker(t => t + 1);
      setTimeout(() => setNewAlert(null), 3000);
    }, 8000);
    return () => clearInterval(iv);
  }, []);

  const navItems = [
    { id: "dashboard", label: "SOC Dashboard", icon: "🛡️" },
    { id: "users", label: "User Profiles", icon: "👥" },
    { id: "honeytokens", label: "Honeytokens", icon: "🪤" },
    { id: "ml", label: "ML Engine", icon: "🧠" },
    { id: "arch", label: "Architecture", icon: "🏗️" },
  ];

  return (
    <div style={{ background: "#060a10", minHeight: "100vh", fontFamily: "'SF Mono', 'Fira Code', monospace", color: "#e2e8f0" }}>
      {/* Toast Alert */}
      {newAlert && (
        <div style={{ position: "fixed", top: 16, right: 16, zIndex: 1000, background: newAlert.type === "CRITICAL" ? "#ff2d55" : "#ff6b00", color: "#fff", padding: "12px 18px", borderRadius: 10, fontSize: 12, fontWeight: 600, maxWidth: 320, boxShadow: "0 4px 24px rgba(0,0,0,0.5)", animation: "slideIn 0.3s ease" }}>
          {newAlert.icon} {newAlert.msg}<br />
          <span style={{ fontWeight: 400, opacity: 0.85, fontSize: 11 }}>{newAlert.sub}</span>
        </div>
      )}

      {/* Sidebar */}
      <div style={{ display: "flex" }}>
        <div style={{ width: 220, minHeight: "100vh", background: "#080c12", borderRight: "1px solid #1e293b", padding: "20px 0", flexShrink: 0, position: "sticky", top: 0 }}>
          {/* Logo */}
          <div style={{ padding: "0 20px 20px", borderBottom: "1px solid #1e293b" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #ff2d55, #ff6b00)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🛡</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#e2e8f0", letterSpacing: 1 }}>BankGuard</div>
                <div style={{ fontSize: 10, color: "#555", letterSpacing: 2 }}>AI INSIDER THREAT</div>
              </div>
            </div>
          </div>

          {/* Status */}
          <div style={{ padding: "12px 20px", borderBottom: "1px solid #1e293b" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#34c759" }} />
              <span style={{ fontSize: 11, color: "#34c759" }}>SYSTEM ONLINE</span>
            </div>
            <div style={{ fontSize: 10, color: "#444" }}>Monitoring 247 users</div>
            <div style={{ fontSize: 10, color: "#ff6b00", marginTop: 2 }}>⚠ {alerts.filter(a => a.type === "HIGH" || a.type === "CRITICAL").length} HIGH threats active</div>
          </div>

          {/* Nav */}
          <div style={{ padding: "12px 12px" }}>
            {navItems.map(item => (
              <div key={item.id} onClick={() => setPage(item.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 8, cursor: "pointer", background: page === item.id ? "#1e293b" : "transparent", color: page === item.id ? "#e2e8f0" : "#555", marginBottom: 4, transition: "all 0.15s", borderLeft: page === item.id ? "2px solid #4a9eff" : "2px solid transparent" }}>
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                <span style={{ fontSize: 13 }}>{item.label}</span>
                {item.id === "dashboard" && alerts.filter(a => a.type === "CRITICAL").length > 0 && (
                  <span style={{ marginLeft: "auto", background: "#ff2d55", color: "#fff", borderRadius: "50%", width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>
                    {alerts.filter(a => a.type === "CRITICAL").length}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Threat level */}
          <div style={{ position: "absolute", bottom: 20, left: 0, right: 0, padding: "0 20px" }}>
            <div style={{ background: "#ff6b0015", border: "1px solid #ff6b0033", borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ fontSize: 10, color: "#ff6b00", fontWeight: 700, marginBottom: 4, letterSpacing: 1 }}>THREAT LEVEL</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#ff6b00" }}>HIGH</div>
              <div style={{ fontSize: 10, color: "#555", marginTop: 2 }}>Escalating · Review required</div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div style={{ flex: 1, padding: 20 }}>
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#e2e8f0" }}>
                {navItems.find(n => n.id === page)?.icon} {navItems.find(n => n.id === page)?.label}
              </div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>
                UEBA · Isolation Forest · Real-time Monitoring · {new Date().toLocaleString("en-IN")}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ background: "#0d1117", border: "1px solid #1e293b", borderRadius: 8, padding: "8px 14px", fontSize: 12, color: "#888" }}>
                🔄 Live: {ticker} events
              </div>
              <div style={{ background: "#ff2d5515", border: "1px solid #ff2d5533", borderRadius: 8, padding: "8px 14px", fontSize: 12, color: "#ff2d55", cursor: "pointer" }}>
                🚨 Emergency Lock
              </div>
            </div>
          </div>

          {/* Page content */}
          {page === "dashboard" && <DashboardPage alerts={alerts} riskHistory={riskHistory} transactions={transactions} heatmap={heatmap} activityLog={activityLog} />}
          {page === "users" && <UsersPage />}
          {page === "honeytokens" && <HoneytokensPage />}
          {page === "ml" && <MLEnginePage />}
          {page === "arch" && <ArchitecturePage />}
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
        @keyframes slideIn { from { transform: translateX(100%); opacity:0; } to { transform:translateX(0); opacity:1; } }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #080c12; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 2px; }
        input[type=range] { accent-color: #4a9eff; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
