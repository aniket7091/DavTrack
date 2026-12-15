import { Link, Outlet, useLocation, useSearchParams } from "react-router";
import { useRef, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Layers,
  Plus,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDashed,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/Auth";

export function Brand() {
  return (
    <div className="brand">
      <img width="32" height="32" src="/mark.svg" alt="" />
      DevTrack
    </div>
  );
}
export function Create() {
  return (
    <Link className="button primary" to="/issues/new">
      <Plus />
      New issue
    </Link>
  );
}
function Sidebar({ close }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const status = params.get("status");
  const links = [
    ["Dashboard", "/", LayoutDashboard],
    ["All issues", "/issues", Layers],
    ["Open", "/issues?status=Open", Circle],
    ["In Progress", "/issues?status=In+Progress", CircleDashed],
    ["Resolved", "/issues?status=Resolved", CircleCheck],
  ];
  return (
    <aside>
      <div className="row">
        <Brand />
        {close && (
          <button aria-label="Close menu" className="icon" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <Create />
      <nav>
        {links.map(([label, url, Icon], i) => (
          <div key={label}>
            {i === 2 && <small>By status</small>}
            <Link
              aria-current={
                (
                  i === 0
                    ? pathname === "/"
                    : i === 1
                      ? pathname.startsWith("/issues") && !status
                      : status === label
                )
                  ? "page"
                  : undefined
              }
              to={url}
            >
              <Icon />
              {label}
            </Link>
          </div>
        ))}
      </nav>
      <footer>
        <div className="avatar">
          {user.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("")
            .toUpperCase()}
        </div>
        <div className="identity">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <button
          className="icon"
          aria-label="Sign out"
          title="Sign out"
          onClick={logout}
        >
          <LogOut />
        </button>
      </footer>
    </aside>
  );
}
export default function Layout() {
  const drawer = useRef(null);
  const { pathname, key, state } = useLocation();
  const [notice, setNotice] = useState("");
  useEffect(() => {
    drawer.current?.close?.();
    setNotice(state?.notice || "");
    const timeout = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timeout);
  }, [key, state]);
  return (
    <div className="shell">
      <div className="desktop">
        <Sidebar />
      </div>
      <dialog aria-label="Navigation" ref={drawer} className="drawer">
        <Sidebar close={() => drawer.current.close()} />
      </dialog>
      <div className="workspace">
        <header>
          <button
            className="icon mobile"
            aria-label="Open menu"
            onClick={() => drawer.current.showModal()}
          >
            <Menu />
          </button>
          <span>Workspace</span>
          <ChevronRight />
          {pathname === "/" ? "Dashboard" : <Link to="/issues">Issues</Link>}
          {pathname.startsWith("/issues/") && (
            <>
              <ChevronRight />
              {pathname.endsWith("/new")
                ? "New issue"
                : pathname.endsWith("/edit")
                  ? "Edit"
                  : "Details"}
            </>
          )}
          <div className="mobile">
            <Create />
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {notice}
        </div>
      )}
    </div>
  );
}
