import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "./Auth";
import { auth, tokenKey } from "../services/api";

jest.mock("../services/api", () => ({
  tokenKey: "test-session",
  auth: { me: jest.fn(), signIn: jest.fn() },
  issues: {},
}));

function Probe() {
  const { user, message } = useAuth();
  return (
    <div>
      <div data-testid="user">{user ? user.name : "none"}</div>
      <div data-testid="message">{message}</div>
    </div>
  );
}

// Errors shaped like the api.js interceptor produces: plain Error
// carrying .response with the HTTP status.
function httpError(status, message) {
  const err = new Error(message);
  err.response = { status, data: { message } };
  return err;
}

function mount() {
  sessionStorage.setItem(tokenKey, "session");
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
  jest.resetAllMocks();
});

test("keeps the session token on a network failure during refresh", async () => {
  // Network failure: no response at all.
  auth.me.mockRejectedValue(
    new Error("Cannot reach DevTrack. Check your connection and try again."),
  );
  mount();
  expect(screen.getByRole("status")).toHaveTextContent("Checking session");
  expect(await screen.findByTestId("message")).toHaveTextContent(
    "Cannot reach DevTrack",
  );
  expect(sessionStorage.getItem(tokenKey)).toBe("session");
  expect(screen.getByTestId("user")).toHaveTextContent("none");
});

test("keeps the session token on a 500 during refresh", async () => {
  auth.me.mockRejectedValue(httpError(500, "Internal server error"));
  mount();
  expect(await screen.findByTestId("message")).toHaveTextContent(
    "Internal server error",
  );
  expect(sessionStorage.getItem(tokenKey)).toBe("session");
});

test("clears the session on a real 401 (expired JWT)", async () => {
  auth.me.mockRejectedValue(httpError(401, "Invalid or expired session"));
  mount();
  // In production the api.js interceptor clears the token and fires
  // "session-expired" *before* rejecting, which is what stops Auth.js
  // from surfacing the raw server message here. The service mock
  // bypasses the interceptor, so fire the event the way it would.
  act(() => window.dispatchEvent(new Event("session-expired")));
  expect(await screen.findByTestId("message")).toHaveTextContent(
    "Session expired. Sign in again.",
  );
  expect(screen.getByTestId("user")).toHaveTextContent("none");
});

test("restores the user when the session check succeeds", async () => {
  auth.me.mockResolvedValue({ name: "Test User" });
  mount();
  expect(await screen.findByTestId("user")).toHaveTextContent("Test User");
  expect(sessionStorage.getItem(tokenKey)).toBe("session");
});
