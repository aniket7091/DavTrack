import { useState, useRef, useCallback, useEffect } from "react";
import { useSearchParams, useLocation, useNavigate } from "react-router";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { issues } from "../services/api";
import { Create } from "../components/Layout";
import { choices, Feedback, IssueTable, useData } from "../components/common";

export default function Issues() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const [target, select] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dialog = useRef(null);
  const search = params.get("search") || "";
  const [term, setTerm] = useState(search);
  const result = useData(
    useCallback(() => issues.list(Object.fromEntries(params)), [params]),
  );
  const { data } = result;
  const change = useCallback(
    (values, replace = false) => {
      const next = new URLSearchParams(params);
      next.delete("page");
      Object.entries(values).forEach(([name, value]) =>
        value ? next.set(name, value) : next.delete(name),
      );
      setParams(next, { replace });
    },
    [params, setParams],
  );
  useEffect(() => {
    setTerm(search);
  }, [search, key]);
  useEffect(() => {
    if (term === search) return;
    const timer = setTimeout(() => change({ search: term }, true), 300);
    return () => clearTimeout(timer);
  }, [term, search, change]);
  async function remove() {
    if (busy) return;
    setBusy(true);
    try {
      await issues.remove(target._id);
      dialog.current.close();
      result.retry();
      const next = new URLSearchParams(params);
      if (data.items.length === 1 && data.page > 1)
        next.set("page", data.page - 1);
      navigate(
        { pathname: "/issues", search: next.toString() },
        { replace: true, state: { notice: "Issue deleted." } },
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Issues {data && <span className="count">{data.total}</span>}</h1>
        <div className="desktop">
          <Create />
        </div>
      </div>
      <section className="panel">
        <div className="filters">
          <div className="search">
            <Search />
            <input
              type="search"
              aria-label="Search issues"
              maxLength={100}
              placeholder="Search issues…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          {Object.entries(choices).map(([field, values]) => (
            <select
              key={field}
              aria-label={field}
              value={params.get(field) || ""}
              onChange={(e) => change({ [field]: e.target.value })}
            >
              <option value="">
                {field[0].toUpperCase() + field.slice(1)}
              </option>
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
          <select
            aria-label="Sort issues"
            value={
              (params.get("sort") || "createdAt") +
              "-" +
              (params.get("order") || "desc")
            }
            onChange={(e) => {
              const [sort, order] = e.target.value.split("-");
              change({ sort, order });
            }}
          >
            <option value="createdAt-desc">Newest first</option>
            <option value="createdAt-asc">Oldest first</option>
            <option value="priority-desc">Highest priority</option>
            <option value="priority-asc">Lowest priority</option>
          </select>
          {params.size > 0 && (
            <button onClick={() => setParams({})}>Reset</button>
          )}
        </div>
        {!data ? (
          <Feedback {...result} />
        ) : (
          <>
            <IssueTable
              items={data.items}
              filtered={params.size > 0}
              onDelete={(issue) => {
                select(issue);
                setError("");
                dialog.current.showModal();
              }}
            />
            {data.pages > 1 && (
              <div className="pagination">
                Page {data.page} of {data.pages}
                <button
                  aria-label="Previous page"
                  disabled={data.page === 1}
                  onClick={() => change({ page: data.page - 1 })}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next page"
                  disabled={data.page >= data.pages}
                  onClick={() => change({ page: data.page + 1 })}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </>
        )}
      </section>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2 id="delete-title">Delete {target?.issueKey}?</h2>
        <p>“{target?.title}” will be permanently deleted.</p>
        {error && <div role="alert">{error}</div>}
        <div className="actions">
          <button disabled={busy} onClick={() => dialog.current.close()}>
            Cancel
          </button>
          <button className="danger" disabled={busy} onClick={remove}>
            {busy ? "Deleting…" : "Delete issue"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
