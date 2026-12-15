import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AppRoutes } from "./App";
import { AuthProvider } from "./context/Auth";
import { auth, issues, tokenKey } from "./services/api";

jest.mock("./services/api", () => ({
  tokenKey: "test-session",
  auth: { me: jest.fn(), signIn: jest.fn() },
  issues: {
    list: jest.fn(),
    stats: jest.fn(),
    create: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
  },
}));
const user = { name: "Test User", email: "test@example.org" };
const row = {
  _id: "1",
  issueKey: "DT-123",
  title: "CSV export",
  createdAt: "2026-01-01",
  type: "Incident",
  priority: "High",
  status: "Open",
  environment: "Production",
};
function mount(path, authenticated = false) {
  if (authenticated) {
    sessionStorage.setItem(tokenKey, "session");
    auth.me.mockResolvedValue(user);
  }
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}
function fill(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
beforeEach(() => {
  sessionStorage.clear();
  jest.resetAllMocks();
});
test("redirects private routes to sign in and toggles visibility", () => {
  mount("/issues");
  const password = screen.getByPlaceholderText("Enter your password");
  expect(password).toHaveAttribute("type", "password");
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(password).toHaveAttribute("type", "text");
});
test("registration rejects mismatched passwords before submission", () => {
  mount("/register");
  fill("Full name", user.name);
  fill("Email address", user.email);
  fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
    target: { value: "password1" },
  });
  fill("Confirm password", "password2");
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match");
  expect(auth.signIn).not.toHaveBeenCalled();
});
test("login failure, subsequent success and logout", async () => {
  auth.signIn
    .mockRejectedValueOnce(new Error("Incorrect credentials"))
    .mockResolvedValueOnce({ token: "session", user });
  issues.stats.mockReturnValue(new Promise(() => {}));
  mount("/login");
  fill("Email address", user.email);
  fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
    target: { value: "password1" },
  });
  const submit = screen.getByRole("button", { name: "Sign in" });
  fireEvent.click(submit);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Incorrect credentials",
  );
  fireEvent.click(submit);
  await screen.findByRole("button", { name: "Sign out" });
  expect(sessionStorage.getItem(tokenKey)).toBe("session");
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(sessionStorage.getItem(tokenKey)).toBeNull();
  expect(await screen.findByText("Welcome back")).toBeVisible();
});
test("restores a session, loads issues, and handles expiry", async () => {
  issues.list.mockResolvedValue({ items: [row], page: 1, pages: 1, total: 1 });
  mount("/issues?priority=High", true);
  expect(screen.getByRole("status")).toHaveTextContent("Checking session");
  expect(await screen.findByText("DT-123")).toBeVisible();
  expect(screen.getByText("CSV export")).toHaveAttribute("href", "/issues/1");
  expect(issues.list).toHaveBeenCalledWith({ priority: "High" });
  act(() => window.dispatchEvent(new Event("session-expired")));
  expect(await screen.findByRole("alert")).toHaveTextContent("Session expired");
});
test("loading, retry and empty list", async () => {
  let reject;
  issues.list
    .mockReturnValueOnce(
      new Promise((_, fail) => {
        reject = fail;
      }),
    )
    .mockResolvedValueOnce({ items: [], total: 0, pages: 0 });
  mount("/issues", true);
  await screen.findByText("Loading…");
  await act(async () => reject(new Error("Offline")));
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  fireEvent.click(screen.getByText("Retry"));
  expect(await screen.findByText("No issues yet")).toBeVisible();
});
test("issue form checks whitespace and prevents duplicate submissions", async () => {
  issues.create.mockReturnValue(new Promise(() => {}));
  mount("/issues/new", true);
  await screen.findByLabelText("Title");
  fill("Title", "   ");
  fill("Description", "Steps");
  const submit = screen.getByRole("button", { name: "Create issue" });
  fireEvent.click(submit);
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a title");
  fill("Title", "Bug report");
  fireEvent.click(submit);
  await waitFor(() => expect(submit).toBeDisabled());
  fireEvent.click(submit);
  expect(issues.create).toHaveBeenCalledTimes(1);
});

test("saving an edit refreshes details without a browser reload", async () => {
  const changed = { ...row, title: "Updated report" };
  issues.get.mockResolvedValueOnce(row).mockResolvedValueOnce(changed);
  issues.update.mockResolvedValue(changed);
  mount("/issues/1/edit", true);
  await screen.findByLabelText("Title");
  fill("Title", changed.title);
  fill("Description", "Export occasionally fails");
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(
    await screen.findByRole("heading", { name: changed.title }),
  ).toBeVisible();
  expect(issues.update).toHaveBeenCalledWith(
    "1",
    expect.objectContaining({ title: changed.title }),
  );
});
