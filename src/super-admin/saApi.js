const PROD_BACKEND_URL = "https://documind-backend-84cf.onrender.com";

const RAW_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8000" : PROD_BACKEND_URL);

const API_BASE = RAW_BASE.replace(/\/$/, "") + "/api/super-admin";

const GATEWAY_KEY = import.meta.env.VITE_SA_GATEWAY_KEY || "dm_gw_secret_49201";

const TOKEN_KEY = "dm_sa_token";
const CSRF_KEY = "dm_sa_csrf";

export function clearSuperAdminSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(CSRF_KEY);
}

export async function saFetch(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const token = sessionStorage.getItem(TOKEN_KEY) || "";
  const csrfToken = sessionStorage.getItem(CSRF_KEY) || "";

  const headers = {
    "Content-Type": "application/json",
    ...(GATEWAY_KEY ? { "X-Admin-Gateway-Key": GATEWAY_KEY } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(method !== "GET" && csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      clearSuperAdminSession();
    }
    const err = new Error(data.detail || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  if (data.session_token) {
    sessionStorage.setItem(TOKEN_KEY, data.session_token);
  }
  if (data.csrf_token) {
    sessionStorage.setItem(CSRF_KEY, data.csrf_token);
  }
  if (endpoint === "/auth/logout") {
    clearSuperAdminSession();
  }

  return data;
}
