import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  Users,
  Eye,
  MousePointerClick,
  Timer,
  TrendingDown,
  Ticket,
  Layers,
  Target,
} from "lucide-react";

const GOLD = "#c5a059";
const GOLDS = ["#c5a059", "#d8b46b", "#a5803c", "#e8cf92", "#8a6d32"];

const fmtTime = (s) => {
  if (!s) return "0s";
  const m = Math.floor(s / 60);
  return m ? `${m}m ${s % 60}s` : `${s}s`;
};

const Kpi = ({ icon: Icon, label, value, sub, testId }) => (
  <div
    data-testid={testId}
    className="steel-panel flex flex-col justify-between p-5"
  >
    <Icon size={16} className="text-[#c5a059]" />
    <p className="mt-5 font-cond text-4xl font-extrabold leading-none text-[#f2ece0]">
      {value}
    </p>
    <p className="mt-2 text-[10px] uppercase leading-tight tracking-[0.18em] text-slate-400">
      {label}
    </p>
    {sub && <p className="mt-1 text-[10px] text-slate-500">{sub}</p>}
  </div>
);

const Panel = ({ title, children, testId, note }) => (
  <div data-testid={testId} className="steel-panel p-5 sm:p-6">
    <div className="flex items-baseline justify-between gap-4">
      <h3 className="font-cond text-lg font-bold uppercase tracking-[0.12em] text-[#f2ece0]">
        {title}
      </h3>
      {note && (
        <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          {note}
        </span>
      )}
    </div>
    <div className="mt-5">{children}</div>
  </div>
);

const Bars = ({ rows, testId }) => {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul data-testid={testId} className="space-y-3">
      {rows.length === 0 && (
        <li className="text-xs text-slate-500">No data in this range yet.</li>
      )}
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 truncate text-xs text-slate-300">
              {r.label}
              {r.path && r.path !== r.label && (
                <span className="ml-2 font-mono text-[10px] text-slate-500">
                  {r.path}
                </span>
              )}
            </span>
            <span className="font-cond text-sm font-bold text-[#e2cf9e]">
              {r.value}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full bg-white/[0.06]">
            <div
              className="h-full bg-[#c5a059]"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

const tooltipStyle = {
  contentStyle: {
    background: "#0d1219",
    border: "1px solid rgba(197,160,89,0.35)",
    borderRadius: 0,
    fontSize: 12,
  },
  labelStyle: { color: "#c5a059", fontSize: 11 },
};

export const Dashboard = ({ data, days, onDays }) => {
  const k = data.kpis;
  const l = data.last24;

  const last24 = l
    ? [
        { label: "Visitors", value: l.visitors, testId: "last24-visitors" },
        { label: "Page views", value: l.pageviews, testId: "last24-pageviews" },
        { label: "Actions", value: l.conversions, testId: "last24-conversions" },
        { label: "Bookings", value: l.bookings, testId: "last24-bookings" },
        { label: "Call backs", value: l.enquiries, testId: "last24-enquiries" },
        { label: "Offers", value: l.leads, testId: "last24-leads" },
        {
          label: "Barbers applied",
          value: l.applications,
          testId: "last24-applications",
        },
      ]
    : [];

  return (
    <div data-testid="analytics-dashboard">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="label">Site performance</span>
          <h1 className="mt-3 font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0] sm:text-5xl">
            Dashboard
          </h1>
        </div>
        <div className="flex gap-2" data-testid="range-picker">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onDays(d)}
              data-testid={`range-${d}`}
              className={`min-h-[40px] border px-4 font-cond text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${
                days === d
                  ? "border-[#c5a059] bg-[#c5a059] text-[#0a0d12]"
                  : "border-white/12 text-slate-300 hover:border-[#c5a059] hover:text-[#d8b46b]"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>
      </div>

      {last24.length > 0 && (
        <div
          data-testid="last24-strip"
          className="mt-8 border border-[#c5a059]/25 bg-[#c5a059]/[0.05] p-5"
        >
          <p className="font-cond text-[11px] font-bold uppercase tracking-[0.24em] text-[#c5a059]">
            Last 24 hours
          </p>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 lg:grid-cols-7">
            {last24.map((s) => (
              <div key={s.label} data-testid={s.testId}>
                <p className="font-cond text-3xl font-black leading-none text-[#f3ece0]">
                  {s.value}
                </p>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">        <Kpi
          icon={Users}
          label="Visitors"
          value={k.visitors}
          testId="kpi-visitors"
        />
        <Kpi
          icon={Eye}
          label="Page views"
          value={k.pageviews}
          sub={`${k.views_per_visit} per visit`}
          testId="kpi-pageviews"
        />
        <Kpi
          icon={Timer}
          label="Avg time on site"
          value={fmtTime(k.avg_duration)}
          testId="kpi-duration"
        />
        <Kpi
          icon={TrendingDown}
          label="Bounce rate"
          value={`${k.bounce_rate}%`}
          sub="Single page visits"
          testId="kpi-bounce"
        />
        <Kpi
          icon={MousePointerClick}
          label="Booking & call clicks"
          value={k.conversions}
          testId="kpi-conversions"
        />
        <Kpi
          icon={Target}
          label="Visits that converted"
          value={`${k.conversion_rate}%`}
          testId="kpi-conversion-rate"
        />
        <Kpi
          icon={Ticket}
          label="Offers claimed in range"
          value={k.leads_in_range}
          testId="kpi-leads-range"
        />
        <Kpi
          icon={Layers}
          label="Offers claimed all time"
          value={k.leads_total}
          testId="kpi-leads-total"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Visitors & page views"
          testId="chart-traffic"
          note={`Last ${days} days`}
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.timeseries}>
                <defs>
                  <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  interval="preserveStartEnd"
                  stroke="rgba(255,255,255,0.1)"
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  stroke="rgba(255,255,255,0.1)"
                  allowDecimals={false}
                  width={28}
                />
                <Tooltip {...tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="pageviews"
                  stroke="#6b7789"
                  fill="none"
                  strokeWidth={1.5}
                  name="Page views"
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  stroke={GOLD}
                  strokeWidth={2}
                  fill="url(#gGold)"
                  name="Visitors"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Booking actions per day" testId="chart-conversions">
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.timeseries}>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  interval="preserveStartEnd"
                  stroke="rgba(255,255,255,0.1)"
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  stroke="rgba(255,255,255,0.1)"
                  allowDecimals={false}
                  width={28}
                />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="conversions" name="Actions" fill={GOLD}>
                  {data.timeseries.map((_, i) => (
                    <Cell key={i} fill={GOLDS[i % GOLDS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-4">
        <Panel title="Top pages" testId="panel-top-pages">
          <Bars rows={data.top_pages} testId="list-top-pages" />
        </Panel>
        <Panel title="Where they came from" testId="panel-sources">
          <Bars rows={data.sources} testId="list-sources" />
        </Panel>
        <Panel title="Devices" testId="panel-devices">
          <Bars rows={data.devices} testId="list-devices" />
        </Panel>
        <Panel title="What they clicked" testId="panel-actions">
          <Bars rows={data.actions} testId="list-actions" />
        </Panel>
      </div>

      <p className="mt-6 text-[10px] uppercase tracking-[0.16em] text-slate-500">
        First party stats only. Bots, previews and internal traffic are never
        counted.
      </p>
    </div>
  );
};
