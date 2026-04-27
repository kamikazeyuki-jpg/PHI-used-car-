import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { AlertTriangle, Database, RefreshCw, Search, WalletCards } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from "recharts";
import "./style.css";

const csvSeed = `source,url,title,model,year,grade,mileage,price,seller,location,listed_date
AutoDeal,https://example.com/ad-1,2026 Toyota Vios 1.3 XLE CVT,Toyota Vios,2026,1.3 XLE CVT,10000,650000,Dealer,Makati City,2026-04-26
AutoDeal,https://example.com/ad-2,2025 Toyota Vios 1.3 XLE CVT AT,Toyota Vios,2025,1.3 XLE CVT,14217,646000,Dealer,Makati City,2026-04-26
AutoDeal,https://example.com/ad-3,2022 Toyota Vios 1.3L XLE AT,Toyota Vios,2022,1.3L XLE AT,48000,499000,Dealer,Makati City,2026-04-26
Philkotse,https://example.com/pk-1,2026 Toyota Vios 1.3L XLE CVT,Toyota Vios,2026,1.3L XLE CVT,1000,788000,Verified seller,Manila,2026-04-26
Philkotse,https://example.com/pk-2,2019 Toyota Vios XE,Toyota Vios,2019,XE,77000,420000,Dealer,Metro Manila,2026-04-26
Carmudi,https://example.com/cm-1,2021 Toyota Vios XE CVT,Toyota Vios,2021,XE CVT,30000,488000,Dealer,Quezon City,2026-04-26
Zigwheels,https://example.com/zw-1,2013 Toyota Vios 1.3 J MT,Toyota Vios,2013,1.3 J MT,100000,96000,Dealer,Philippines,2026-04-26
Sample,https://example.com/s1,2021 Toyota Vios E CVT,Toyota Vios,2021,E CVT,24000,618000,Dealer,Metro Manila,2026-04-26
Sample,https://example.com/s2,2020 Toyota Vios E CVT,Toyota Vios,2020,E CVT,53000,522000,Dealer,Laguna,2026-04-26
Sample,https://example.com/s3,2020 Toyota Vios J MT,Toyota Vios,2020,J MT,72000,488000,Private,Quezon City,2026-04-26
Sample,https://example.com/s4,2018 Toyota Vios E CVT,Toyota Vios,2018,E CVT,78000,398000,Private,Makati,2026-04-26
Sample,https://example.com/s5,2017 Toyota Vios Base MT,Toyota Vios,2017,Base MT,125000,292000,Dealer,Rizal,2026-04-26`;

const fixedCosts = [
  ["LTO / transfer / registration", 18000],
  ["Inspection & detailing", 12000],
  ["Basic repair allowance", 25000],
  ["Transport & yard handling", 8000],
  ["Sales buffer", 15000],
];

function peso(v) {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 }).format(v || 0);
}
function median(values) {
  const s = [...values].sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}
function mileageBucket(v) {
  if (v < 40000) return "<40k";
  if (v < 80000) return "40-80k";
  if (v < 120000) return "80-120k";
  return "120k+";
}
function parseCsv(text) {
  const lines = text.trim().split(/\n+/);
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line, idx) => {
    const values = line.split(",");
    const row = Object.fromEntries(headers.map((h, i) => [h, values[i]?.trim() || ""]));
    return {
      id: idx + 1,
      source: row.source,
      url: row.url,
      title: row.title,
      model: row.model,
      year: Number(row.year),
      grade: row.grade,
      mileage: Number(row.mileage),
      price: Number(row.price),
      seller: row.seller,
      location: row.location,
      listedDate: row.listed_date,
    };
  }).filter((x) => x.model && x.year && x.price);
}

function Metric({ title, value, sub }) {
  return <div className="card metric"><p>{title}</p><strong>{value}</strong><span>{sub}</span></div>;
}

function App() {
  const [csvText, setCsvText] = useState(csvSeed);
  const [rows, setRows] = useState(() => parseCsv(csvSeed));
  const [query, setQuery] = useState("Vios");
  const [source, setSource] = useState("all");
  const [mileage, setMileage] = useState("all");
  const [margin, setMargin] = useState(65000);
  const [tab, setTab] = useState("list");

  const filtered = useMemo(() => rows.filter((x) => {
    const q = `${x.title} ${x.model} ${x.grade}`.toLowerCase().includes(query.toLowerCase());
    const s = source === "all" || x.source === source;
    const m = mileage === "all" || mileageBucket(x.mileage) === mileage;
    return q && s && m;
  }), [rows, query, source, mileage]);

  const prices = filtered.map((x) => x.price);
  const med = median(prices);
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const totalCost = fixedCosts.reduce((a, [, b]) => a + b, 0);
  const buyLimit = Math.max(0, med - totalCost - margin);
  const sources = ["all", ...Array.from(new Set(rows.map((x) => x.source)))];

  const sourceChart = Array.from(new Set(filtered.map((x) => x.source))).map((name) => {
    const list = filtered.filter((x) => x.source === name);
    return { source: name, count: list.length, median: median(list.map((x) => x.price)) };
  });

  const segmentRows = Object.values(filtered.reduce((acc, x) => {
    const key = `${x.year} / ${mileageBucket(x.mileage)}`;
    acc[key] ||= { segment: key, prices: [], count: 0 };
    acc[key].prices.push(x.price); acc[key].count += 1;
    return acc;
  }, {})).map((x) => ({ ...x, median: median(x.prices), min: Math.min(...x.prices), max: Math.max(...x.prices) }));

  const weeklyTrend = [
    { week: "W-5", median: Math.round(med * 0.95), count: Math.max(1, rows.length - 5) },
    { week: "W-4", median: Math.round(med * 0.97), count: Math.max(1, rows.length - 3) },
    { week: "W-3", median: Math.round(med * 0.96), count: Math.max(1, rows.length - 2) },
    { week: "W-2", median: Math.round(med * 0.99), count: Math.max(1, rows.length - 1) },
    { week: "Now", median: med, count: rows.length },
  ];

  const importCsv = () => {
    try { setRows(parseCsv(csvText)); } catch { alert("CSVの形式を確認してください"); }
  };

  return (
    <main className="page">
      <section className="hero">
        <div>
          <div className="badge"><Database size={18} /> Data-connected prototype</div>
          <h1>Toyota Vios 相場モニター</h1>
          <p>スクレイピング結果CSVを貼り付けると、相場・掲載数・セグメント・買取上限が即時更新されます。</p>
        </div>
        <button onClick={importCsv}><RefreshCw size={16} />CSVを取り込む</button>
      </section>

      <section className="card">
        <h2>データ取込</h2>
        <p className="muted">列名: source,url,title,model,year,grade,mileage,price,seller,location,listed_date</p>
        <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} />
      </section>

      <section className="card filters">
        <label><span>検索</span><div className="search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} /></div></label>
        <label><span>ソース</span><select value={source} onChange={(e) => setSource(e.target.value)}>{sources.map((s) => <option key={s} value={s}>{s === "all" ? "すべて" : s}</option>)}</select></label>
        <label><span>走行距離</span><select value={mileage} onChange={(e) => setMileage(e.target.value)}><option value="all">すべて</option><option value="<40k">40k未満</option><option value="40-80k">40k〜80k</option><option value="80-120k">80k〜120k</option><option value="120k+">120k以上</option></select></label>
      </section>

      <section className="metrics">
        <Metric title="中央値" value={peso(med)} sub="条件一致の中心価格" />
        <Metric title="レンジ" value={`${peso(min)}〜${peso(max)}`} sub="安値〜高値" />
        <Metric title="掲載数" value={`${filtered.length}台`} sub={`${rows.length}台取込済み`} />
        <Metric title="買取上限" value={peso(buyLimit)} sub="固定費・粗利控除後" />
      </section>

      <nav className="tabs">
        {["list","segment","source","buy"].map((t) => <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{({list:"掲載",segment:"セグメント",source:"ソース比較",buy:"買取"})[t]}</button>)}
      </nav>

      {tab === "list" && <section className="card list">{filtered.map((x) => <div key={x.id} className="row"><div><b>{x.year} {x.title}</b><p>{x.source} / {x.mileage.toLocaleString()} km / {x.location} / {x.seller}</p></div><strong>{peso(x.price)}</strong></div>)}</section>}

      {tab === "segment" && <section className="card"><table><thead><tr><th>セグメント</th><th>掲載数</th><th>中央値</th><th>安値</th><th>高値</th></tr></thead><tbody>{segmentRows.map((r) => <tr key={r.segment}><td>{r.segment}</td><td>{r.count}</td><td>{peso(r.median)}</td><td>{peso(r.min)}</td><td>{peso(r.max)}</td></tr>)}</tbody></table></section>}

      {tab === "source" && <section className="grid2"><div className="card chart"><h2>ソース別中央値</h2><ResponsiveContainer width="100%" height={280}><BarChart data={sourceChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="source" /><YAxis /><Tooltip formatter={(v) => peso(v)} /><Bar dataKey="median" /></BarChart></ResponsiveContainer></div><div className="card chart"><h2>週次推移の器</h2><ResponsiveContainer width="100%" height={280}><LineChart data={weeklyTrend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="week" /><YAxis /><Tooltip /><Line dataKey="median" strokeWidth={3} /><Line dataKey="count" strokeWidth={3} /></LineChart></ResponsiveContainer></div></section>}

      {tab === "buy" && <section className="grid2"><div className="card buy"><div className="title"><WalletCards size={20} /><h2>買取上限</h2></div><label><span>目標粗利</span><input type="number" value={margin} onChange={(e) => setMargin(Number(e.target.value || 0))} /></label><div className="result"><p>推奨買取上限</p><strong>{peso(buyLimit)}</strong><span>中央値 {peso(med)} − 固定費 {peso(totalCost)} − 粗利 {peso(margin)}</span></div></div><div className="card">{fixedCosts.map(([n, a]) => <div key={n} className="cost"><span>{n}</span><b>{peso(a)}</b></div>)}<div className="cost total"><span>Total</span><b>{peso(totalCost)}</b></div></div></section>}

      <section className="card note"><AlertTriangle size={22} /><div><h2>次に接続する処理</h2><p>Python scraper → CSV保存 → この画面で取込、またはAPI化して自動反映。最初はPhilkotse / AutoDeal / Carmudi / Zigwheelsを別々に正規化し、重複URLとタイトル類似で除外します。</p></div></section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
