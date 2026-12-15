import { useState, useEffect } from "react";
import { Link } from "react-router";
import {
  Circle,
  CircleCheck,
  CircleDashed,
  Inbox,
  Pencil,
  Trash2,
  Bug,
  TriangleAlert,
  TrendingUp,
} from "lucide-react";
export const choices = {
  type: ["Bug", "Incident", "Improvement"],
  priority: ["Low", "Medium", "High", "Critical"],
  environment: ["Development", "Staging", "Production"],
  status: ["Open", "In Progress", "Resolved"],
};
export const defaults = {
  type: "Bug",
  priority: "Medium",
  environment: "Development",
  status: "Open",
};
export const date = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function useData(load) {
  const [state, setState] = useState({});
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let current = true;
    setState({});
    load()
      .then((data) => {
        if (current) setState({ data });
      })
      .catch((err) => {
        if (current) setState({ error: err.message });
      });
    return () => {
      current = false;
    };
  }, [load, revision]);
  return { ...state, retry: () => setRevision((n) => n + 1) };
}
export function Feedback({ error, retry }) {
  return error ? (
    <div role="alert">
      {error} <button onClick={retry}>Retry</button>
    </div>
  ) : (
    <div className="loading" role="status">
      Loading…
    </div>
  );
}
export function Badge({ value }) {
  const Icon = {
    Open: Circle,
    "In Progress": CircleDashed,
    Resolved: CircleCheck,
    Bug: Bug,
    Incident: TriangleAlert,
    Improvement: TrendingUp,
  }[value];
  return (
    <span className="badge" data-value={value}>
      {Icon ? <Icon /> : <i />}
      {value}
    </span>
  );
}
export function IssueTable({ items, onDelete, filtered }) {
  if (!items.length)
    return (
      <div className="empty">
        <Inbox />
        <h2>{filtered ? "No matching issues" : "No issues yet"}</h2>
        {filtered ? (
          <Link to="/issues">Clear filters</Link>
        ) : (
          <Link to="/issues/new">Create your first issue</Link>
        )}
      </div>
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Issue</th>
            <th>Type</th>
            <th>Priority</th>
            <th>Status</th>
            {onDelete && <th>Environment</th>}
            <th>Created</th>
            {onDelete && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((issue) => (
            <tr key={issue._id}>
              <td>
                <Link className="title" to={"/issues/" + issue._id}>
                  <code>{issue.issueKey}</code>
                  {issue.title}
                </Link>
              </td>
              <td>
                <Badge value={issue.type} />
              </td>
              <td>
                <Badge value={issue.priority} />
              </td>
              <td>
                <Badge value={issue.status} />
              </td>
              {onDelete && <td>{issue.environment}</td>}
              <td>{date(issue.createdAt)}</td>
              {onDelete && (
                <td>
                  <Link
                    className="icon"
                    aria-label={"Edit " + issue.issueKey}
                    to={"/issues/" + issue._id + "/edit"}
                  >
                    <Pencil />
                  </Link>
                  <button
                    className="icon red"
                    aria-label={"Delete " + issue.issueKey}
                    onClick={() => onDelete(issue)}
                  >
                    <Trash2 />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
