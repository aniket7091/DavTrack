import { useCallback, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";
import { Pencil, ArrowLeft } from "lucide-react";
import { issues } from "../services/api";
import { choices, Badge, Feedback, useData } from "../components/common";
import IssueForm from "./IssueForm";
export default function Issue({ edit }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const result = useData(useCallback(() => issues.get(id), [id]));
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const issue = result.data;
  if (!issue) return <Feedback {...result} />;
  if (edit) return <IssueForm issue={issue} />;
  async function change(status) {
    setBusy(true);
    setError("");
    try {
      await issues.update(id, { status });
      result.retry();
      navigate("/issues/" + id, {
        replace: true,
        state: { notice: "Status updated." },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="stack">
      <div className="row">
        <Link to="/issues">
          <ArrowLeft />
          All issues
        </Link>
        <Link className="button" to="edit">
          <Pencil />
          Edit issue
        </Link>
      </div>
      <div className="detail">
        <section className="panel stack">
          <code>{issue.issueKey}</code>
          <h1>{issue.title}</h1>
          <h2>Description</h2>
          <div className="description">{issue.description}</div>
        </section>
        <section className="panel stack">
          <label>
            Status
            <select
              disabled={busy}
              value={issue.status}
              onChange={(e) => change(e.target.value)}
            >
              {choices.status.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {error && <div role="alert">{error}</div>}
          <dl>
            {[
              ["Type", <Badge value={issue.type} />],
              ["Priority", <Badge value={issue.priority} />],
              ["Environment", issue.environment],
            ].map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <dl>
            {[
              ["Created", issue.createdAt],
              ["Updated", issue.updatedAt],
              ["Resolved", issue.resolvedAt],
            ].map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value ? new Date(value).toLocaleString() : "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </article>
  );
}
