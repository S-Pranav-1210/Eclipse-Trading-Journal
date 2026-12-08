import { useState, useEffect } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer
} from "recharts";
import {
  LayoutDashboard, BookOpen, ChartNoAxesCombined, CalendarDays,
  Settings, Search, Bell, Plus, Wallet, Target, Trophy,
  TrendingUp, Trash2, Menu, X, ArrowUpRight, ChevronRight,
  Download, RotateCcw, Upload, ShieldCheck, Pencil, Check,
  CirclePlus
} from "lucide-react";
import "./index.css";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Trade Journal", icon: BookOpen },
  { label: "Analytics", icon: ChartNoAxesCombined },
  { label: "Calendar", icon: CalendarDays },
  { label: "Trading Rules", icon: ShieldCheck },
  { label: "Settings", icon: Settings }
];

const starterRules = [];

function getStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function StatCard({ title, value, change, icon: Icon, color, data }) {
  return (
    <div className={`stat-card ${color || ""}`}>
      <div className="stat-top">
        <div>
          <p className="stat-title">{title}</p>
          <h2>{value}</h2>
          <p className="stat-change">{change}</p>
        </div>
        <div className="stat-icon"><Icon size={25} /></div>
      </div>
      <div className="stat-spark">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.length ? data : [{ value: 0 }, { value: 0 }]}>
            <Area type="monotone" dataKey="value" stroke="currentColor"
              fill="currentColor" fillOpacity={0.08} strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TradeTable({ trades, deleteTrade, editTrade, currency }) {
  const money = n => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: currency || "INR", maximumFractionDigits: 2
  }).format(Number(n) || 0);

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Instrument</th><th>Direction</th><th>Entry</th><th>Exit</th>
            <th>Strategy</th><th>P&amp;L</th><th>Date</th><th>Action</th></tr>
        </thead>
        <tbody>
          {trades.map(t => (
            <tr key={t.id}>
              <td className="instrument-cell">{t.instrument}</td>
              <td><span className={`trade-badge ${(t.type || "BUY").toLowerCase()}`}>{t.type}</span></td>
              <td>{t.entry}</td><td>{t.exit}</td><td>{t.strategy || "—"}</td>
              <td className={Number(t.pnl) >= 0 ? "positive" : "negative"}>{money(t.pnl)}</td>
              <td>{t.date}</td>
              <td><div className="table-actions">
                <button className="edit-button" onClick={() => editTrade(t)}>Edit</button>
                <button className="delete-button" onClick={() => deleteTrade(t.id)} title="Delete trade"><Trash2 size={16} /></button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!trades.length && <div className="empty-table"><BookOpen size={35}/><p>No trades found.</p><span>Try changing your filters or add a trade.</span></div>}
    </div>
  );
}

// One-time clean start: remove any old demo trades and preset rules.
// Username and workspace settings are preserved. The marker prevents this
// reset from running again, so newly recorded trades/rules won't be erased.
const ECLIPSE_CLEAN_START_KEY = "eclipse_clean_start_v1";
if (!localStorage.getItem(ECLIPSE_CLEAN_START_KEY)) {
  localStorage.setItem("eclipse_trades", JSON.stringify([]));
  localStorage.setItem("eclipse_rules", JSON.stringify([]));
  localStorage.setItem(ECLIPSE_CLEAN_START_KEY, "true");
}

function App() {
  const [username, setUsername] = useState(() => localStorage.getItem("eclipse_username") || "");
  const [entered, setEntered] = useState(() => localStorage.getItem("eclipse_entered") === "true");
  const [trades, setTrades] = useState(() => getStored("eclipse_trades", []));
  const [settings, setSettings] = useState(() => getStored("eclipse_settings", {
    currency: "INR", defaultInstrument: "XAUUSD", defaultStrategy: "",
    notifications: false, compactMode: false, showConfirmDelete: true
  }));
  const [rules, setRules] = useState(() => {
    const saved = getStored("eclipse_rules", starterRules);
    // Remove the old built-in sample rules; keep any rules the user created.
    const oldPresetIds = new Set(["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"]);
    return Array.isArray(saved) ? saved.filter(rule => !oldPresetIds.has(rule.id)) : [];
  });
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTradeId, setEditingTradeId] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [ruleDraft, setRuleDraft] = useState({ title: "", category: "General" });
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [ruleChecks, setRuleChecks] = useState({});
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [tradeDirection, setTradeDirection] = useState("All");
  const [tradeResult, setTradeResult] = useState("All");
  const [tradeSort, setTradeSort] = useState("Newest");
  const [strategyFilter, setStrategyFilter] = useState("All");
  const [analyticsRange, setAnalyticsRange] = useState("All time");
  const [form, setForm] = useState({
    instrument: settings.defaultInstrument || "", type: "BUY", entry: "", exit: "",
    sl: "", tp: "", pnl: "", quantity: "1", fees: "0", pnlMode: "manual",
    strategy: settings.defaultStrategy || "", date: new Date().toISOString().slice(0, 10),
    emotion: "Calm", notes: ""
  });

  const money = n => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: settings.currency || "INR", maximumFractionDigits: 2
  }).format(Number(n) || 0);

  useEffect(() => localStorage.setItem("eclipse_trades", JSON.stringify(trades)), [trades]);
  useEffect(() => localStorage.setItem("eclipse_settings", JSON.stringify(settings)), [settings]);
  useEffect(() => localStorage.setItem("eclipse_rules", JSON.stringify(rules)), [rules]);

  const totalPnL = trades.reduce((s, t) => s + Number(t.pnl || 0), 0);
  const wins = trades.filter(t => Number(t.pnl) > 0).length;
  const losses = trades.filter(t => Number(t.pnl) < 0).length;
  const breakeven = trades.filter(t => Number(t.pnl) === 0).length;
  const winRate = trades.length ? wins / trades.length * 100 : 0;
  const grossProfit = trades.filter(t => Number(t.pnl) > 0).reduce((s, t) => s + Number(t.pnl), 0);
  const grossLoss = Math.abs(trades.filter(t => Number(t.pnl) < 0).reduce((s, t) => s + Number(t.pnl), 0));
  const profitFactor = grossLoss ? grossProfit / grossLoss : grossProfit > 0 ? grossProfit : 0;
  const avgWin = wins ? grossProfit / wins : 0;
  const avgLoss = losses ? grossLoss / losses : 0;
  const sortedTrades = [...trades].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const strategies = [...new Set(trades.map(t => t.strategy).filter(Boolean))];

  const analyticsTrades = trades.filter(t => {
    if (analyticsRange === "All time") return true;
    const d = new Date(`${t.date}T00:00:00`);
    const now = new Date();
    if (analyticsRange === "This year") return d.getFullYear() === now.getFullYear();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - (analyticsRange === "Last 30 days" ? 30 : 90));
    return d >= cutoff && d <= now;
  });
  const analyticsPnL = analyticsTrades.reduce((s, t) => s + Number(t.pnl || 0), 0);
  const analyticsWins = analyticsTrades.filter(t => Number(t.pnl) > 0).length;
  const analyticsLosses = analyticsTrades.filter(t => Number(t.pnl) < 0).length;
  const analyticsGrossProfit = analyticsTrades.filter(t => Number(t.pnl) > 0).reduce((s, t) => s + Number(t.pnl), 0);
  const analyticsGrossLoss = Math.abs(analyticsTrades.filter(t => Number(t.pnl) < 0).reduce((s, t) => s + Number(t.pnl), 0));
  const analyticsAvgWin = analyticsWins ? analyticsGrossProfit / analyticsWins : 0;
  const analyticsAvgLoss = analyticsLosses ? analyticsGrossLoss / analyticsLosses : 0;
  const analyticsWinRate = analyticsTrades.length ? analyticsWins / analyticsTrades.length * 100 : 0;
  const analyticsPF = analyticsGrossLoss ? analyticsGrossProfit / analyticsGrossLoss : analyticsGrossProfit > 0 ? analyticsGrossProfit : 0;

  const calendarCells = (() => {
    const y = calendarMonth.getFullYear(), m = calendarMonth.getMonth();
    const offset = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const cells = Array.from({ length: offset }, () => ({ date: null, trades: [], pnl: 0 }));
    for (let day = 1; day <= days; day++) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayTrades = trades.filter(t => t.date === key);
      cells.push({ date: new Date(y, m, day), trades: dayTrades, pnl: dayTrades.reduce((s, t) => s + Number(t.pnl || 0), 0) });
    }
    while (cells.length % 7) cells.push({ date: null, trades: [], pnl: 0 });
    return cells;
  })();

  const filteredTrades = sortedTrades.filter(t => {
    const searchable = `${t.instrument || ""} ${t.strategy || ""} ${t.type || ""} ${t.notes || ""}`.toLowerCase();
    return searchable.includes(search.toLowerCase()) &&
      (tradeDirection === "All" || t.type === tradeDirection) &&
      (tradeResult === "All" ||
        (tradeResult === "Wins" && Number(t.pnl) > 0) ||
        (tradeResult === "Losses" && Number(t.pnl) < 0) ||
        (tradeResult === "Breakeven" && Number(t.pnl) === 0)) &&
      (strategyFilter === "All" || t.strategy === strategyFilter);
  });
  if (tradeSort === "Oldest") filteredTrades.reverse();
  if (tradeSort === "Highest P&L") filteredTrades.sort((a, b) => Number(b.pnl) - Number(a.pnl));
  if (tradeSort === "Lowest P&L") filteredTrades.sort((a, b) => Number(a.pnl) - Number(b.pnl));

  const equityData = [...trades].sort((a, b) => (a.date || "").localeCompare(b.date || "")).reduce((arr, t) => {
    const prev = arr.length ? arr[arr.length - 1].value : 0;
    arr.push({ date: t.date, value: prev + Number(t.pnl || 0) });
    return arr;
  }, []);
  const sparkData = equityData.length ? equityData : [{ value: 0 }, { value: 0 }];
  const [dashboardRange, setDashboardRange] = useState("All time");
  const dashboardTrades = trades.filter(t => {
    if (dashboardRange === "All time") return true;
    const tradeDate = new Date(`${t.date}T00:00:00`);
    const today = new Date();
    if (dashboardRange === "YTD") return tradeDate.getFullYear() === today.getFullYear();
    const days = dashboardRange === "7D" ? 7 : dashboardRange === "30D" ? 30 : 90;
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() - days + 1);
    cutoff.setHours(0, 0, 0, 0);
    return tradeDate >= cutoff && tradeDate <= today;
  });
  const dashPnL = dashboardTrades.reduce((sum, t) => sum + Number(t.pnl || 0), 0);
  const dashWins = dashboardTrades.filter(t => Number(t.pnl) > 0).length;
  const dashLosses = dashboardTrades.filter(t => Number(t.pnl) < 0).length;
  const dashWinRate = dashboardTrades.length ? dashWins / dashboardTrades.length * 100 : 0;
  const dashGrossProfit = dashboardTrades.filter(t => Number(t.pnl) > 0).reduce((sum, t) => sum + Number(t.pnl), 0);
  const dashGrossLoss = Math.abs(dashboardTrades.filter(t => Number(t.pnl) < 0).reduce((sum, t) => sum + Number(t.pnl), 0));
  const dashPF = dashGrossLoss ? dashGrossProfit / dashGrossLoss : dashGrossProfit > 0 ? dashGrossProfit : 0;
  const dashAvgWin = dashWins ? dashGrossProfit / dashWins : 0;
  const dashAvgLoss = dashLosses ? dashGrossLoss / dashLosses : 0;
  const dashboardSortedTrades = [...dashboardTrades].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const dashboardEquityData = [...dashboardTrades].sort((a, b) => (a.date || "").localeCompare(b.date || "")).reduce((arr, t) => {
    const previous = arr.length ? arr[arr.length - 1].value : 0;
    arr.push({ date: t.date, value: previous + Number(t.pnl || 0) });
    return arr;
  }, []);

  function enterApp() {
    if (!username.trim()) return;
    const name = username.trim();
    localStorage.setItem("eclipse_username", name);
    localStorage.setItem("eclipse_entered", "true");
    setUsername(name);
    setEntered(true);
  }
  function logout() {
    localStorage.removeItem("eclipse_entered");
    setEntered(false);
  }
  function changePage(page) { setActivePage(page); setMobileMenu(false); }
  function addRule() {
    const title = ruleDraft.title.trim();
    const category = ruleDraft.category.trim() || "General";
    if (!title) return;
    if (editingRuleId) {
      setRules(prev => prev.map(r => r.id === editingRuleId ? { ...r, title, category } : r));
    } else {
      setRules(prev => [...prev, { id: `rule-${Date.now()}`, title, category, enabled: true }]);
    }
    setRuleDraft({ title: "", category: "General" });
    setEditingRuleId(null);
  }
  function editRule(rule) { setRuleDraft({ title: rule.title, category: rule.category }); setEditingRuleId(rule.id); }
  function cancelRuleEdit() { setRuleDraft({ title: "", category: "General" }); setEditingRuleId(null); }
  function toggleRule(id) { setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r)); }
  function deleteRule(id) { if (window.confirm("Delete this trading rule?")) setRules(prev => prev.filter(r => r.id !== id)); }
  function updateSetting(key, value) { setSettings(prev => ({ ...prev, [key]: value })); }

  function openNewTrade() {
    setEditingTradeId(null);
    setRuleChecks(Object.fromEntries(rules.filter(r => r.enabled).map(r => [r.id, false])));
    setForm({
      instrument: settings.defaultInstrument || "", type: "BUY", entry: "", exit: "",
      sl: "", tp: "", pnl: "", quantity: "1", fees: "0", pnlMode: "manual",
      strategy: settings.defaultStrategy || "", date: new Date().toISOString().slice(0, 10),
      emotion: "Calm", notes: ""
    });
    setModalOpen(true);
  }
  function openEditTrade(t) {
    setEditingTradeId(t.id);
    setRuleChecks(Object.fromEntries((t.ruleChecklist || []).map(item => [item.id, Boolean(item.checked)])));
    setForm({
      instrument: t.instrument || "", type: t.type || "BUY", entry: t.entry ?? "", exit: t.exit ?? "",
      sl: t.sl ?? "", tp: t.tp ?? "", pnl: t.pnl ?? "", quantity: t.quantity ?? "1",
      fees: t.fees ?? "0", pnlMode: t.pnlMode || "manual", strategy: t.strategy || "",
      date: t.date || new Date().toISOString().slice(0, 10), emotion: t.emotion || "Calm", notes: t.notes || ""
    });
    setModalOpen(true);
  }
  function computedPnL() {
    const entry = Number(form.entry), exit = Number(form.exit), qty = Number(form.quantity || 0), fees = Number(form.fees || 0);
    if (!Number.isFinite(entry) || !Number.isFinite(exit)) return 0;
    return (exit - entry) * qty * (form.type === "BUY" ? 1 : -1) - fees;
  }
  function addTrade(event) {
    event.preventDefault();
    if (!form.instrument.trim() || form.entry === "" || form.exit === "" || (form.pnlMode === "manual" && form.pnl === "")) return;
    const enabledRules = rules.filter(r => r.enabled);
    const checklistSnapshot = enabledRules.map(r => ({ id: r.id, title: r.title, category: r.category, checked: Boolean(ruleChecks[r.id]) }));
    const checkedCount = checklistSnapshot.filter(r => r.checked).length;
    const compliance = checklistSnapshot.length ? checkedCount / checklistSnapshot.length * 100 : null;
    if (checklistSnapshot.length && checkedCount !== checklistSnapshot.length &&
      !window.confirm(`You checked ${checkedCount} of ${checklistSnapshot.length} rules. Save this trade with incomplete compliance?`)) return;
    const newTrade = {
      ...form, id: editingTradeId || Date.now(), instrument: form.instrument.trim().toUpperCase(),
      entry: Number(form.entry), exit: Number(form.exit), sl: form.sl === "" ? null : Number(form.sl),
      tp: form.tp === "" ? null : Number(form.tp), quantity: Number(form.quantity || 1), fees: Number(form.fees || 0),
      pnl: form.pnlMode === "calculated" ? computedPnL() : Number(form.pnl), strategy: form.strategy.trim(),
      notes: form.notes.trim(), ruleChecklist: checklistSnapshot, ruleCompliance: compliance,
      rulesChecked: checkedCount, rulesTotal: checklistSnapshot.length
    };
    setTrades(prev => editingTradeId ? prev.map(t => t.id === editingTradeId ? newTrade : t) : [newTrade, ...prev]);
    setModalOpen(false);
    setEditingTradeId(null);
  }
  function deleteTrade(id) {
    if (settings.showConfirmDelete && !window.confirm("Delete this trade?")) return;
    setTrades(prev => prev.filter(t => t.id !== id));
  }
  function exportCSV() {
    const headers = ["Instrument", "Direction", "Entry", "Exit", "Stop Loss", "Take Profit", "PnL", "Strategy", "Date", "Emotion", "Notes"];
    const rows = trades.map(t => [t.instrument, t.type, t.entry, t.exit, t.sl, t.tp, t.pnl, t.strategy, t.date, t.emotion, t.notes]);
    const csv = [headers, ...rows].map(row => row.map(v => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" }), url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "eclipse-trades.csv"; link.click(); URL.revokeObjectURL(url);
  }
  function exportBackup() {
    const backup = { app: "ECLIPSE", version: 1, username, trades, settings, rules, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = "eclipse-backup.json"; link.click(); URL.revokeObjectURL(url);
  }
  function importBackup(event) {
    const file = event.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const backup = JSON.parse(reader.result);
        if (!Array.isArray(backup.trades)) { alert("Invalid backup file."); return; }
        if (!window.confirm("Import backup? This replaces your current trades.")) return;
        setTrades(backup.trades);
        if (backup.settings) setSettings(backup.settings);
        if (Array.isArray(backup.rules)) setRules(backup.rules);
        if (backup.username) { setUsername(backup.username); localStorage.setItem("eclipse_username", backup.username); }
        alert("Backup imported successfully.");
      } catch { alert("Could not read backup file."); }
    };
    reader.readAsText(file); event.target.value = "";
  }
  function clearAllTrades() { if (window.confirm("Permanently delete all trades?")) setTrades([]); }

  if (!entered) return (
    <div className="login-screen"><div className="login-grid" />
      <div className="login-box">
        <div className="login-brand"><div className="eclipse-symbol" /><h1>ECLIPSE</h1><p>TRADING JOURNAL</p></div>
        <div className="login-content">
          <span className="eyebrow">PERSONAL TRADING SPACE</span><h2>Welcome to ECLIPSE</h2>
          <p>Enter your username to access your trading universe.</p>
          <input placeholder="Enter your username" value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === "Enter" && enterApp()} />
          <button className="primary-button login-button" onClick={enterApp}>ENTER DASHBOARD <ArrowUpRight size={18}/></button>
          <span className="login-foot">YOUR TRADES. YOUR DATA. YOUR JOURNEY.</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      {mobileMenu && <div className="mobile-overlay" onClick={() => setMobileMenu(false)} />}
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand"><div className="eclipse-symbol" /><h1>ECLIPSE</h1><p>TRADING JOURNAL</p></div>
        <nav className="desktop-nav">
          {navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${activePage === label ? "active" : ""}`} onClick={() => changePage(label)}><Icon size={21}/><span>{label}</span></button>)}
        </nav>
        <div className="sidebar-promo"><TrendingUp size={30}/><h3>Trade Smarter</h3><p>Track. Analyze. Improve.</p><span>YOUR EDGE STARTS HERE</span></div>
        <button className="profile-button" onClick={logout}><div className="avatar">{username.charAt(0).toUpperCase()}</div><div className="profile-text"><strong>{username}</strong><span>Personal Account</span></div><ChevronRight size={19}/></button>
      </aside>

      <main className={`main-content ${settings.compactMode ? "compact-mode" : ""}`}>
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X/> : <Menu/>}</button>
          <div className="search-box"><Search size={19}/><input placeholder="Search trades..." value={search} onChange={e => setSearch(e.target.value)}/></div>
          <div className="top-actions"><button className="icon-button notification"><Bell size={21}/><span/></button><button className="primary-button" onClick={openNewTrade}><Plus size={19}/><span>Add Trade</span></button></div>
        </header>

        <div className="page-heading">
          <div><span className="eyebrow">{activePage.toUpperCase()}</span><h1>{activePage === "Dashboard" ? "Overview — All Trading" : activePage}</h1><p>{activePage === "Dashboard" ? `Welcome back, ${username}. Review your trading performance.` : `ECLIPSE ${activePage.toLowerCase()} workspace.`}</p></div>
          <div className="date-filter"><CalendarDays size={17}/><span>All Time</span></div>
        </div>

        {activePage === "Dashboard" && (
          <div className="eclipse-dashboard">
            <div className="dashboard-period-toolbar">
              <div className="period-toolbar-copy"><span>PERFORMANCE WINDOW</span><strong>{dashboardRange === "All time" ? "Lifetime overview" : dashboardRange === "YTD" ? "Year to date" : `Last ${dashboardRange}`}</strong></div>
              <div className="dashboard-period-buttons">{["7D", "30D", "90D", "YTD", "All time"].map(range => <button key={range} className={dashboardRange === range ? "active" : ""} onClick={() => setDashboardRange(range)}>{range}</button>)}</div>
            </div>
            <section className="eclipse-metrics-grid">
              <div className="eclipse-metric-card main-metric">
                <div className="eclipse-metric-header"><span>NET PROFIT / LOSS</span><Wallet size={15}/></div>
                <h2 className={dashPnL >= 0 ? "positive" : "negative"}>{money(dashPnL)}</h2>
                <div className="metric-bottom"><span>{dashboardTrades.length} total trades</span><span className="metric-indicator">{dashPnL >= 0 ? "▲" : "▼"} OVERALL</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>WIN RATE</span><Target size={15}/></div>
                <h2 className="metric-cyan">{dashWinRate.toFixed(1)}%</h2>
                <div className="metric-bottom"><span>{dashWins} winning trades</span><span>{dashLosses} losses</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>PROFIT FACTOR</span><TrendingUp size={15}/></div>
                <h2 className="metric-green">{dashPF.toFixed(2)}</h2>
                <div className="metric-bottom"><span>Gross profit / loss</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>TOTAL TRADES</span><ChartNoAxesCombined size={15}/></div>
                <h2>{dashboardTrades.length}</h2>
                <div className="metric-bottom"><span>{dashWins} wins</span><span>{dashLosses} losses</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>AVG. WIN / LOSS</span><Target size={15}/></div>
                <h2 className="metric-cyan">{dashAvgLoss > 0 ? (dashAvgWin / dashAvgLoss).toFixed(2) : "—"}</h2>
                <div className="metric-bottom"><span>Average ratio</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>AVERAGE WIN</span><ArrowUpRight size={15}/></div>
                <h2 className="metric-green">{money(dashAvgWin)}</h2>
                <div className="metric-bottom"><span>Winning trades</span></div>
              </div>
              <div className="eclipse-metric-card">
                <div className="eclipse-metric-header"><span>AVERAGE LOSS</span><TrendingUp size={15}/></div>
                <h2 className="metric-red">{money(-dashAvgLoss)}</h2>
                <div className="metric-bottom"><span>Losing trades</span></div>
              </div>
            </section>

            <section className="eclipse-ai-panel">
              <div className="ai-panel-top"><div className="ai-panel-label"><span className="ai-status-dot"/>ECLIPSE INTELLIGENCE<span className="ai-live-badge">PERSONAL ANALYSIS</span></div><span className="ai-version">ECLIPSE · CORE</span></div>
              <div className="ai-panel-content">
                <div className="ai-visual">
                  <div className="holo-stage" aria-hidden="true">
                    <div className="holo-grid" />
                    <div className="holo-floor" />

                    <div className="holo-ring holo-ring-outer" />
                    <div className="holo-ring holo-ring-mid" />
                    <div className="holo-ring holo-ring-inner" />
                    <div className="holo-ticks" />
                    <div className="holo-radar" />

                    <div className="holo-crosshair">
                      <span /><span /><span /><span />
                    </div>

                    <div className="holo-core">
                      <div className="holo-core-glow" />
                      <div className="holo-core-sphere" />
                      <div className="holo-core-highlight" />
                      <div className="holo-core-orbit" />
                    </div>

                    <div className="holo-scanline" />
                    <div className="holo-node holo-node-1" />
                    <div className="holo-node holo-node-2" />
                    <div className="holo-node holo-node-3" />
                    <div className="holo-node holo-node-4" />

                    <div className="holo-label holo-label-left">
                      <span>CORE SYSTEM</span><strong>ONLINE</strong>
                    </div>
                    <div className="holo-label holo-label-right">
                      <span>NEURAL LINK</span><strong>ACTIVE</strong>
                    </div>
                    <div className="holo-coordinate">ECLIPSE // INTELLIGENCE</div>
                  </div>
                </div>
                <div className="ai-analysis"><span className="ai-eyebrow">YOUR TRADING PROFILE</span><h2>{dashboardTrades.length === 0 ? <>Your journey begins <em>here.</em></> : dashPnL > 0 ? <>Your edge is taking <em>shape.</em></> : dashPnL < 0 ? <>Focus on process, not <em>profit.</em></> : <>Consistency creates <em>your edge.</em></>}</h2><p>{dashboardTrades.length === 0 ? "Start recording your trades to unlock your performance insights, patterns and personal trading statistics." : `You've recorded ${dashboardTrades.length} trades with a ${dashWinRate.toFixed(1)}% win rate. Your profit factor is ${dashPF.toFixed(2)}. Use your journal to identify what works and refine your execution.`}</p><div className="ai-insight-chips"><span>Win rate · {dashWinRate.toFixed(1)}%</span><span>Profit factor · {dashPF.toFixed(2)}</span><span>Trades · {dashboardTrades.length}</span></div><button className="ai-action-button" onClick={() => changePage("Analytics")}>Explore Performance<ArrowUpRight size={16}/></button></div>
              </div>
              <div className="ai-panel-footer"><div><span>RECORDED TRADES</span><strong>{dashboardTrades.length}</strong></div><div><span>WIN RATE</span><strong className="metric-green">{dashWinRate.toFixed(1)}%</strong></div><div><span>PROFIT FACTOR</span><strong className="metric-cyan">{dashPF.toFixed(2)}</strong></div><div><span>ACCOUNT STATUS</span><strong>{dashboardTrades.length ? "TRACKING ACTIVE" : "AWAITING DATA"}</strong></div></div>
            </section>

            <section className="eclipse-lower-grid">
              <div className="eclipse-chart-panel"><div className="eclipse-panel-heading"><div><span className="panel-eyebrow">PERFORMANCE</span><h3>Equity Curve</h3></div><div className="chart-current-value"><span>NET P&amp;L</span><strong className={dashPnL >= 0 ? "positive" : "negative"}>{money(dashPnL)}</strong></div></div><div className="eclipse-equity-chart">{dashboardEquityData.length > 0 ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={dashboardEquityData}><defs><linearGradient id="eclipseEquityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00D9FF" stopOpacity={0.24}/><stop offset="95%" stopColor="#00D9FF" stopOpacity={0}/></linearGradient></defs><XAxis dataKey="date" tick={{fill:"#66758D",fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#66758D",fontSize:10}} axisLine={false} tickLine={false} width={55}/><Tooltip contentStyle={{background:"#0B111D",border:"1px solid #26374B",borderRadius:8,color:"#E8F0FA"}} formatter={value=>[money(value),"Equity"]}/><Area type="monotone" dataKey="value" stroke="#00D9FF" strokeWidth={2} fill="url(#eclipseEquityFill)" dot={false} activeDot={{r:4,fill:"#00D9FF",stroke:"#FFFFFF",strokeWidth:1}}/></AreaChart></ResponsiveContainer> : <div className="eclipse-empty-chart"><TrendingUp size={30}/><p>Your equity curve will appear here</p><span>Record your first trade to start tracking.</span></div>}</div></div>
              <div className="eclipse-chart-panel daily-pnl-panel"><div className="eclipse-panel-heading"><div><span className="panel-eyebrow">TRADE DISTRIBUTION</span><h3>Daily P&amp;L</h3></div></div><div className="daily-pnl-content">{dashboardTrades.length > 0 ? <div className="daily-pnl-bars">{dashboardSortedTrades.slice(0,12).reverse().map(trade=><div className="daily-pnl-bar-item" key={trade.id}><div className="daily-pnl-bar-track"><div className={`daily-pnl-bar ${Number(trade.pnl)>=0?"bar-profit":"bar-loss"}`} style={{height: `${Math.max(12,Math.min(100,(Math.abs(Number(trade.pnl))/(Math.max(...dashboardSortedTrades.slice(0,12).map(t=>Math.abs(Number(t.pnl))))||1))*100))}%`}} title={`${trade.date}: ${money(trade.pnl)}`}/></div><span>{trade.date?.slice(8,10)}</span></div>)}</div> : <div className="eclipse-empty-chart"><ChartNoAxesCombined size={30}/><p>No trading data yet</p><span>Your daily results will be visualized here.</span></div>}</div><div className="daily-pnl-legend"><span><i className="legend-profit"/>Profit</span><span><i className="legend-loss"/>Loss</span></div></div>
            </section>

            <section className="eclipse-recent-panel"><div className="eclipse-panel-heading"><div><span className="panel-eyebrow">TRADE ACTIVITY</span><h3>Recent Trades</h3></div><button className="eclipse-view-all" onClick={() => changePage("Trade Journal")}>View Journal<ArrowUpRight size={15}/></button></div>{dashboardTrades.length>0 ? <div className="eclipse-recent-list">{dashboardSortedTrades.slice(0,5).map(trade=><div className="eclipse-recent-row" key={trade.id}><div className="recent-symbol"><div className={`symbol-icon ${trade.type==="BUY"?"symbol-buy":"symbol-sell"}`}>{trade.type==="BUY"?"↗":"↘"}</div><div><strong>{trade.instrument}</strong><span>{trade.strategy||"Manual strategy"}</span></div></div><div className="recent-direction"><span className={trade.type==="BUY"?"buy-tag":"sell-tag"}>{trade.type}</span></div><div className="recent-date"><span>DATE</span><strong>{trade.date}</strong></div><div className="recent-result"><span>P&amp;L</span><strong className={Number(trade.pnl)>=0?"positive":"negative"}>{money(trade.pnl)}</strong></div></div>)}</div> : <div className="eclipse-empty-recent"><BookOpen size={24}/><p>Your trade history is empty.</p><button className="ai-action-button" onClick={openNewTrade}><Plus size={16}/>Record Your First Trade</button></div>}</section>
          </div>
        )}

        {activePage === "Trade Journal" && <section className="panel journal-panel">
          <div className="panel-heading"><div><h3>Trade Journal</h3><p>Review and manage your recorded trades.</p></div><button className="secondary-button" onClick={exportCSV}><Download size={16}/> Export CSV</button></div>
          <div className="trade-filters">
            <label className="filter-control"><span>Direction</span><select value={tradeDirection} onChange={e => setTradeDirection(e.target.value)}><option>All</option><option>BUY</option><option>SELL</option></select></label>
            <label className="filter-control"><span>Result</span><select value={tradeResult} onChange={e => setTradeResult(e.target.value)}><option>All</option><option>Wins</option><option>Losses</option><option>Breakeven</option></select></label>
            <label className="filter-control"><span>Strategy</span><select value={strategyFilter} onChange={e => setStrategyFilter(e.target.value)}><option>All</option>{strategies.map(s => <option key={s}>{s}</option>)}</select></label>
            <label className="filter-control"><span>Sort By</span><select value={tradeSort} onChange={e => setTradeSort(e.target.value)}><option>Newest</option><option>Oldest</option><option>Highest P&amp;L</option><option>Lowest P&amp;L</option></select></label>
            <button className="filter-reset" onClick={() => {setTradeDirection("All");setTradeResult("All");setTradeSort("Newest");setStrategyFilter("All");setSearch("");}}><RotateCcw size={16}/> Reset</button>
          </div>
          <TradeTable trades={filteredTrades} deleteTrade={deleteTrade} editTrade={openEditTrade} currency={settings.currency}/>
        </section>}

        {activePage === "Analytics" && <section className="analytics-page">
          <div className="analytics-header"><div><span className="eyebrow">PERFORMANCE INTELLIGENCE</span><h2>Analytics</h2><p>Understand your trading performance in depth.</p></div>
            <select className="analytics-range" value={analyticsRange} onChange={e => setAnalyticsRange(e.target.value)}><option>All time</option><option>This year</option><option>Last 30 days</option><option>Last 90 days</option></select></div>
          <div className="analytics-stats">
            <div className="analytics-card"><span>Net P&amp;L</span><strong className={analyticsPnL >= 0 ? "positive" : "negative"}>{money(analyticsPnL)}</strong></div>
            <div className="analytics-card"><span>Win Rate</span><strong>{analyticsWinRate.toFixed(1)}%</strong></div>
            <div className="analytics-card"><span>Profit Factor</span><strong>{analyticsPF.toFixed(2)}</strong></div>
            <div className="analytics-card"><span>Trades</span><strong>{analyticsTrades.length}</strong></div>
          </div>
          <div className="panel analytics-chart-panel"><div className="panel-heading"><div><h3>Equity Curve</h3><p>Cumulative results across selected period</p></div></div>
            <div className="analytics-equity-chart">{analyticsTrades.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={[...analyticsTrades].sort((a,b) => (a.date || "").localeCompare(b.date || "")).reduce((a,t) => {const p=a.length?a[a.length-1].value:0;a.push({date:t.date,value:p+Number(t.pnl||0)});return a;},[])}>
              <defs><linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00E5FF" stopOpacity={0.35}/><stop offset="100%" stopColor="#9D4DFF" stopOpacity={0.02}/></linearGradient></defs>
              <XAxis dataKey="date" tick={{fill:"#8195B5",fontSize:10}} axisLine={false} tickLine={false}/><YAxis tick={{fill:"#8195B5",fontSize:11}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{background:"#091321",border:"1px solid #13CFFF",borderRadius:10}} formatter={v => [money(v),"P&L"]}/>
              <Area type="monotone" dataKey="value" stroke="#11DFFF" strokeWidth={3} fill="url(#analyticsGradient)"/>
            </AreaChart></ResponsiveContainer> : <div className="empty-chart"><TrendingUp size={35}/><p>No analytics data for this period.</p></div>}</div>
          </div>
          <div className="analytics-grid">
            <div className="panel analytics-detail-panel"><div className="panel-heading"><h3>Profit &amp; Loss Breakdown</h3></div><div className="analytics-detail-list">
              <div><span>Gross Profit</span><strong className="positive">{money(analyticsGrossProfit)}</strong></div><div><span>Gross Loss</span><strong className="negative">{money(analyticsGrossLoss)}</strong></div>
              <div><span>Average Win</span><strong className="positive">{money(analyticsAvgWin)}</strong></div><div><span>Average Loss</span><strong className="negative">{money(analyticsAvgLoss)}</strong></div>
              <div><span>Winning Trades</span><strong>{analyticsWins}</strong></div><div><span>Losing Trades</span><strong>{analyticsLosses}</strong></div>
            </div></div>
            <div className="panel analytics-detail-panel"><div className="panel-heading"><h3>Strategy Performance</h3></div>
              {strategies.length ? <div className="strategy-performance">{strategies.map(strategy => {const ts=analyticsTrades.filter(t=>t.strategy===strategy);const p=ts.reduce((s,t)=>s+Number(t.pnl||0),0);const w=ts.filter(t=>Number(t.pnl)>0).length;const rate=ts.length?w/ts.length*100:0;return <div className="strategy-row" key={strategy}><div className="strategy-row-top"><strong>{strategy}</strong><span className={p>=0?"positive":"negative"}>{money(p)}</span></div><div className="strategy-bar"><div style={{width:`${rate}%`}}/></div><small>{ts.length} trades · {rate.toFixed(1)}% win rate</small></div>;})}</div> : <div className="empty-chart"><Target size={30}/><p>Add strategies to your trades to compare them.</p></div>}
            </div>
          </div>
          <div className="panel analytics-detail-panel"><div className="panel-heading"><div><h3>Trading Rule Compliance</h3><p>How consistently you followed your rules</p></div></div>
            {analyticsTrades.some(t=>t.ruleChecklist?.length) ? <div className="rule-analytics"><div className="compliance-summary"><strong>{(analyticsTrades.filter(t=>t.ruleChecklist?.length).reduce((s,t)=>s+Number(t.ruleCompliance||0),0)/analyticsTrades.filter(t=>t.ruleChecklist?.length).length).toFixed(1)}%</strong><span>Average compliance</span></div>
              <div className="compliance-trades">{analyticsTrades.filter(t=>t.ruleChecklist?.length).map(t=><div className="compliance-trade" key={t.id}><span>{t.instrument} · {t.date}</span><strong>{Number(t.ruleCompliance||0).toFixed(0)}%</strong></div>)}</div></div> : <div className="empty-chart"><ShieldCheck size={30}/><p>Complete trading checklists to see compliance analytics.</p></div>}
          </div>
        </section>}

        {activePage === "Calendar" && <section className="panel calendar-panel">
          <div className="panel-heading"><div><h3>Trading Calendar</h3><p>Daily trading results overview.</p></div><div className="calendar-nav"><button onClick={()=>setCalendarMonth(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1))}>‹</button><strong>{calendarMonth.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</strong><button onClick={()=>setCalendarMonth(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1))}>›</button></div></div>
          <div className="calendar-grid">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div className="calendar-weekday" key={d}>{d}</div>)}
            {calendarCells.map((cell,i)=><div className={`calendar-cell ${!cell.date?"blank":""} ${cell.pnl>0?"day-profit":cell.pnl<0?"day-loss":""}`} key={i}>{cell.date && <><span className="calendar-day-number">{cell.date.getDate()}</span>{cell.trades.length>0 && <div className="calendar-cell-result"><span className="calendar-trade-count">{cell.trades.length} trade{cell.trades.length>1?"s":""}</span><strong className={`calendar-day-pnl ${cell.pnl>=0?"positive":"negative"}`}>{money(cell.pnl)}</strong></div>}</>}</div>)}
          </div>
          <div className="calendar-legend"><span><i className="profit-dot"/> Profitable day</span><span><i className="loss-dot"/> Losing day</span></div>
        </section>}

        {activePage === "Trading Rules" && <section className="rules-page rules-workspace">
          <div className="rules-page-header rules-custom-header"><div><span className="eyebrow">YOUR PLAN · YOUR RULES</span><h2>Trading Rules</h2><p>Create the standards you want to follow. Nothing is pre-filled.</p></div>
            <div className="rules-summary"><ShieldCheck size={22}/><div><strong>{rules.filter(r=>r.enabled).length}</strong><span>Active rules · {rules.length} total</span></div></div>
          </div>
          <div className="panel rules-editor rules-create-card"><div className="panel-heading"><div><h3>{editingRuleId ? "Edit your rule" : "Create a rule"}</h3><p>Write it clearly so you can check it before every trade.</p></div><span className="rules-form-state">{editingRuleId ? "EDITING" : "NEW RULE"}</span></div>
            <div className="rule-form rules-custom-form"><input className="rule-title-input" placeholder="Example: Only enter after a confirmed liquidity sweep..." value={ruleDraft.title} onChange={e=>setRuleDraft(p=>({...p,title:e.target.value}))}/>
              <input className="rule-category-input" placeholder="Category (e.g. Risk, Setup, Mindset)" value={ruleDraft.category} onChange={e=>setRuleDraft(p=>({...p,category:e.target.value}))}/>
              <button className="primary-button" onClick={addRule} disabled={!ruleDraft.title.trim()}>{editingRuleId?<Check size={17}/>:<CirclePlus size={17}/>} {editingRuleId?"Save changes":"Add rule"}</button>
              {editingRuleId && <button className="secondary-button" onClick={cancelRuleEdit}>Cancel</button>}
            </div>
          </div>
          {rules.length ? [...new Set(rules.map(r => (r.category || "General").trim() || "General"))].sort((a,b)=>a.localeCompare(b)).map(category=>{const cr=rules.filter(r=>(r.category || "General").trim()===category);return <div className="panel rule-category-panel rules-custom-category" key={category}><div className="panel-heading"><div><h3>{category}</h3><p>{cr.filter(r=>r.enabled).length} enabled · {cr.length} total</p></div><span className="category-count">{cr.length.toString().padStart(2,"0")}</span></div>
            <div className="rules-list">{cr.map(rule=><div className={`rule-item ${rule.enabled?"enabled":"disabled"}`} key={rule.id}><div className="rule-item-main"><button className={`rule-toggle ${rule.enabled?"on":""}`} onClick={()=>toggleRule(rule.id)} aria-label={rule.enabled?"Disable rule":"Enable rule"}>{rule.enabled&&<Check size={14}/>}</button><div className="rule-item-text"><strong>{rule.title}</strong><span>{rule.enabled?"Included in trade checklist":"Disabled · excluded from checklist"}</span></div></div><div className="rule-actions"><button className="edit-button" onClick={()=>editRule(rule)}><Pencil size={15}/> Edit</button><button className="delete-button" onClick={()=>deleteRule(rule.id)} title="Delete rule"><Trash2 size={16}/></button></div></div>)}</div></div>;}) : <div className="panel rules-empty-state"><div className="rules-empty-icon"><ShieldCheck size={30}/></div><h3>Your trading plan starts here</h3><p>There are no rules yet. Add your first personal rule above. You can edit, enable, disable, or delete it anytime.</p></div>}
          <div className="panel rules-info"><ShieldCheck size={24}/><div><h3>Checklist attached to each trade</h3><p>Only enabled rules appear when you record a trade. The checklist is saved with the trade as a snapshot, so editing your rules later will not rewrite your trade history.</p></div></div>
        </section>}

        {activePage === "Settings" && <section className="settings-page">
          <div className="panel settings-panel"><div className="panel-heading"><div><h3>General Settings</h3><p>Customize your ECLIPSE workspace.</p></div></div>
            <div className="settings-list">
              <div className="setting-row"><div><strong>Currency</strong><span>Currency used for displaying P&amp;L.</span></div><select value={settings.currency} onChange={e=>updateSetting("currency",e.target.value)}><option value="INR">INR — ₹</option><option value="USD">USD — $</option><option value="EUR">EUR — €</option><option value="GBP">GBP — £</option></select></div>
              <div className="setting-row"><div><strong>Default Instrument</strong><span>Prefill the instrument when adding a trade.</span></div><input value={settings.defaultInstrument} onChange={e=>updateSetting("defaultInstrument",e.target.value)} /></div>
              <div className="setting-row"><div><strong>Default Strategy</strong><span>Optional strategy prefilled in the trade form.</span></div><input value={settings.defaultStrategy} onChange={e=>updateSetting("defaultStrategy",e.target.value)} placeholder="Strategy name"/></div>
              <div className="setting-row"><div><strong>Compact Mode</strong><span>Use a denser layout.</span></div><input type="checkbox" checked={settings.compactMode} onChange={e=>updateSetting("compactMode",e.target.checked)}/></div>
              <div className="setting-row"><div><strong>Confirm Before Delete</strong><span>Ask before deleting a trade.</span></div><input type="checkbox" checked={settings.showConfirmDelete} onChange={e=>updateSetting("showConfirmDelete",e.target.checked)}/></div>
            </div>
          </div>
          <div className="panel settings-panel"><div className="panel-heading"><div><h3>Data Management</h3><p>Export, restore or clear your trading data.</p></div></div>
            <div className="settings-actions"><button className="secondary-button" onClick={exportCSV}><Download size={17}/> Export trades CSV</button><button className="secondary-button" onClick={exportBackup}><Download size={17}/> Download full backup</button><label className="secondary-button upload-button"><Upload size={17}/> Restore backup<input type="file" accept="application/json,.json" hidden onChange={importBackup}/></label><button className="danger-button" onClick={clearAllTrades}><Trash2 size={17}/> Delete all trades</button></div>
          </div>
          <div className="panel settings-panel"><div className="panel-heading"><div><h3>Account</h3><p>Local profile information.</p></div></div><div className="settings-actions"><button className="secondary-button" onClick={logout}>Log out</button></div></div>
        </section>}
      </main>

      {modalOpen && <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget){setModalOpen(false);setEditingTradeId(null);}}}>
        <div className="trade-modal">
          <div className="modal-header"><div><span className="eyebrow">{editingTradeId?"EDIT TRADE":"NEW TRADE"}</span><h2>{editingTradeId?"Update Trade":"Record a Trade"}</h2></div><button className="icon-button" onClick={()=>{setModalOpen(false);setEditingTradeId(null);}}><X size={20}/></button></div>
          <form onSubmit={addTrade}>
            <div className="form-grid">
              <div className="form-field"><label>Instrument</label><input required value={form.instrument} onChange={e=>setForm({...form,instrument:e.target.value})} placeholder="XAUUSD"/></div>
              <div className="form-field"><label>Direction</label><select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>BUY</option><option>SELL</option></select></div>
              <div className="form-field"><label>Entry Price</label><input required type="number" step="any" value={form.entry} onChange={e=>setForm({...form,entry:e.target.value})}/></div>
              <div className="form-field"><label>Exit Price</label><input required type="number" step="any" value={form.exit} onChange={e=>setForm({...form,exit:e.target.value})}/></div>
              <div className="form-field"><label>Stop Loss</label><input type="number" step="any" value={form.sl} onChange={e=>setForm({...form,sl:e.target.value})} placeholder="Optional"/></div>
              <div className="form-field"><label>Take Profit</label><input type="number" step="any" value={form.tp} onChange={e=>setForm({...form,tp:e.target.value})} placeholder="Optional"/></div>
              <div className="form-field"><label>Quantity</label><input type="number" step="any" min="0" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></div>
              <div className="form-field"><label>Fees</label><input type="number" step="any" min="0" value={form.fees} onChange={e=>setForm({...form,fees:e.target.value})}/></div>
              <div className="form-field"><label>P&amp;L Calculation</label><select value={form.pnlMode} onChange={e=>setForm({...form,pnlMode:e.target.value})}><option value="manual">Manual</option><option value="calculated">Calculate from prices</option></select></div>
              {form.pnlMode==="manual" ? <div className="form-field"><label>Profit / Loss</label><input required type="number" step="any" value={form.pnl} onChange={e=>setForm({...form,pnl:e.target.value})}/></div> : <div className="form-field calculated-pnl"><label>Calculated P&amp;L</label><strong className={computedPnL()>=0?"positive":"negative"}>{money(computedPnL())}</strong></div>}
              <div className="form-field"><label>Strategy</label><input value={form.strategy} onChange={e=>setForm({...form,strategy:e.target.value})} placeholder="e.g. Liquidity Sweep"/></div>
              <div className="form-field"><label>Date</label><input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
              <div className="form-field"><label>Emotion</label><select value={form.emotion} onChange={e=>setForm({...form,emotion:e.target.value})}><option>Calm</option><option>Confident</option><option>Fearful</option><option>Greedy</option><option>Frustrated</option><option>FOMO</option><option>Neutral</option></select></div>
            </div>
            <div className="form-field notes-field"><label>Trade Notes</label><textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Describe your setup, execution, mistakes or observations..."/></div>
            <div className="trade-checklist"><div className="checklist-heading"><div><ShieldCheck size={20}/><h3>Trading Rules Checklist</h3></div><span>{rules.filter(r=>r.enabled&&ruleChecks[r.id]).length}/{rules.filter(r=>r.enabled).length}</span></div><p>Confirm that you followed your enabled rules before saving.</p>
              {rules.some(r=>r.enabled)?<div className="checklist-list">{rules.filter(r=>r.enabled).map(rule=><label className={`checklist-item ${ruleChecks[rule.id]?"checked":""}`} key={rule.id}><input type="checkbox" checked={Boolean(ruleChecks[rule.id])} onChange={e=>setRuleChecks({...ruleChecks,[rule.id]:e.target.checked})}/><span className="custom-checkbox">{ruleChecks[rule.id]&&<Check size={14}/>}</span><span className="checklist-rule-text">{rule.title}</span><span className="checklist-category">{rule.category}</span></label>)}</div>:<div className="empty-text">No active rules. Add them from the Trading Rules page.</div>}
            </div>
            <div className="modal-footer"><button type="button" className="secondary-button" onClick={()=>{setModalOpen(false);setEditingTradeId(null);}}>Cancel</button><button type="submit" className="primary-button"><Check size={17}/>{editingTradeId?"Update Trade":"Save Trade"}</button></div>
          </form>
        </div>
      </div>}
    </div>
  );
}

export default App;
