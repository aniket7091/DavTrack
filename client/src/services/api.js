import axios from "axios";

export const tokenKey = "devtrack.session";
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "/api",
  timeout: 15000,
});
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (response) => response.data.data,
  (error) => {
    const { response, config } = error;
    const token = sessionStorage.getItem(tokenKey);
    if (
      response?.status === 401 &&
      token &&
      config?.headers.Authorization === "Bearer " + token
    ) {
      sessionStorage.removeItem(tokenKey);
      window.dispatchEvent(new Event("session-expired"));
    }
    // Normalize to a plain Error with the server's message so every
    // consumer can keep using err.message, but preserve `response` so
    // callers (Auth.js) can still distinguish 401 from network/5xx.
    const data = response?.data;
    const normalized = new Error(
      data?.errors?.[0]?.message ||
        data?.message ||
        "Cannot reach DevTrack. Check your connection and try again.",
    );
    normalized.response = response;
    return Promise.reject(normalized);
  },
);
export const auth = {
  signIn: (mode, values) => api.post("/auth/" + mode, values),
  me: () => api.get("/auth/me"),
};
export const issues = {
  stats: () => api.get("/stats"),
  list: (params) => api.get("/issues", { params }),
  get: (id) => api.get("/issues/" + id),
  create: (values) => api.post("/issues", values),
  update: (id, values) => api.patch("/issues/" + id, values),
  remove: (id) => api.delete("/issues/" + id),
};
