import { createContext, useContext, useEffect, useState } from "react";
import { auth, tokenKey } from "../services/api";
const Context = createContext(null);
export const useAuth = () => useContext(Context);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!sessionStorage.getItem(tokenKey));
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    function expired() {
      setUser(null);
      setMessage("Session expired. Sign in again.");
    }
    window.addEventListener("session-expired", expired);
    if (sessionStorage.getItem(tokenKey))
      auth
        .me()
        .then((profile) => {
          if (active) setUser(profile);
        })
        .catch((error) => {
          if (!active) return;
          // The interceptor already clears the token and fires
          // "session-expired" on a real 401 for the current token.
          // Anything else here (network failure, 5xx, timeout) is
          // transient: keep the token so a refresh keeps the session,
          // and surface the interceptor's message. A genuine expiry
          // arrives via the session-expired listener above.
          if (error?.response?.status !== 401) {
            setMessage(error.message);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    return () => {
      active = false;
      window.removeEventListener("session-expired", expired);
    };
  }, []);
  async function signIn(mode, values) {
    const result = await auth.signIn(mode, values);
    sessionStorage.setItem(tokenKey, result.token);
    setMessage("");
    setUser(result.user);
  }
  function logout() {
    sessionStorage.removeItem(tokenKey);
    setUser(null);
    setMessage("");
  }
  return (
    <Context.Provider value={{ user, signIn, logout, message }}>
      {loading ? <p role="status">Checking session…</p> : children}
    </Context.Provider>
  );
}
