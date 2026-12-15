import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { issues } from "../services/api";
import { choices, defaults } from "../components/common";

export default function IssueForm({ issue }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (!fields.title.trim() || !fields.description.trim())
      return setError("Enter a title and description.");
    setBusy(true);
    try {
      const saved = issue
        ? await issues.update(issue._id, fields)
        : await issues.create(fields);
      navigate("/issues/" + saved._id, {
        replace: true,
        state: { notice: issue ? "Changes saved." : "Issue created." },
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <div className="editor stack">
      <h1>{issue ? "Edit " + issue.issueKey : "New issue"}</h1>
      <form className="panel stack" onSubmit={submit}>
        <label>
          Title
          <input
            name="title"
            maxLength={160}
            required
            defaultValue={issue?.title}
            placeholder="Summarize the issue"
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            rows={7}
            maxLength={5000}
            required
            defaultValue={issue?.description}
            placeholder="Describe the impact, steps to reproduce, and expected behavior."
          />
        </label>
        <div className="fields">
          {Object.entries(choices).map(([field, values]) => (
            <label key={field}>
              {field[0].toUpperCase() + field.slice(1)}
              <select name={field} defaultValue={(issue || defaults)[field]}>
                {values.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="actions">
          <Link
            className="button"
            to={issue ? "/issues/" + issue._id : "/issues"}
          >
            Cancel
          </Link>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : issue ? "Save changes" : "Create issue"}
          </button>
        </div>
      </form>
    </div>
  );
}
