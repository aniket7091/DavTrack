import { Link } from "react-router";
import {
  Layers,
  Circle,
  CircleDashed,
  CircleCheck,
  ArrowRight,
  TriangleAlert,
} from "lucide-react";
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LabelList,
  ResponsiveContainer,
} from "recharts";
import { issues } from "../services/api";
import { Create } from "../components/Layout";
import { Feedback, IssueTable, useData } from "../components/common";

const colors = {
  Open: "#3673e5",
  "In Progress": "#e5a332",
  Resolved: "#209879",
  Critical: "#d35055",
  High: "#e78c43",
  Medium: "#467be4",
  Low: "#93a6c1",
};
function series(counts) {
  return Object.entries(counts).map(([name, value]) => ({
    name,
    value,
    fill: colors[name],
  }));
}
export default function Dashboard() {
  const result = useData(issues.stats);
  const s = result.data;
  if (!s) return <Feedback {...result} />;
  const status = series(s.byStatus);
  return (
    <div className="stack">
      <div className="row">
        <h1>Dashboard</h1>
        <div className="desktop">
          <Create />
        </div>
      </div>
      <section className="metrics panel">
        {[
          ["Total issues", s.total, Layers],
          ["Open", s.open, Circle],
          ["In Progress", s.inProgress, CircleDashed],
          ["Resolved", s.resolved, CircleCheck],
        ].map(([name, count, Icon], i) => (
          <Link
            key={name}
            to={i ? "/issues?status=" + encodeURIComponent(name) : "/issues"}
          >
            <span>
              <Icon style={{ color: colors[name] }} />
              {name}
            </span>
            <b>{count}</b>
          </Link>
        ))}
      </section>
      <div className="charts">
        <section className="panel chart">
          <div className="row">
            <h2>Issue status</h2>
            <span>{s.resolutionRate}% resolved</span>
          </div>
          <div className="ring-row">
            <div className="ring">
              {s.total > 0 ? (
                <PieChart width={156} height={156}>
                  <Pie
                    data={status.filter((d) => d.value)}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={2}
                    innerRadius={55}
                    outerRadius={74}
                    isAnimationActive={false}
                  />
                </PieChart>
              ) : (
                <div className="zero" />
              )}
              <b>
                {s.total}
                <small>{s.total === 1 ? "Issue" : "Issues"}</small>
              </b>
            </div>
            <div className="legend">
              {status.map(({ name, value, fill }) => (
                <div className="row" key={name}>
                  <i style={{ background: fill }} />
                  {name}
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="panel chart">
          <div className="row">
            <h2>Priority distribution</h2>
            <span className={s.criticalUnresolved ? "urgent" : ""}>
              <TriangleAlert />
              {s.criticalUnresolved} critical unresolved
            </span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart
              layout="vertical"
              data={series(s.byPriority).reverse()}
              margin={{ right: 32, left: 0, top: 8 }}
            >
              <XAxis
                type="number"
                hide
                domain={[0, Math.max(1, ...Object.values(s.byPriority))]}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={68}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#48566b", fontSize: 13 }}
              />
              <Bar
                dataKey="value"
                background={{ fill: "#f1f4f8", radius: 4 }}
                barSize={13}
                radius={4}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="value"
                  position="right"
                  offset={9}
                  fill="#334155"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
      <section className="panel">
        <div className="row heading">
          <h2>Recent issues</h2>
          <Link to="/issues">
            View all <ArrowRight />
          </Link>
        </div>
        <IssueTable items={s.recent} />
      </section>
    </div>
  );
}
