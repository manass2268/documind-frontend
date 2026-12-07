const API_BASE =
  (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "") +
  "/api/super-admin";

const GATEWAY_KEY = import.meta.env.VITE_SA_GATEWAY_KEY || "";

function getCookie(name) {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : "";
}

export async function saFetch(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const csrfToken = getCookie("sa_csrf_token");

  const headers = {
    "Content-Type": "application/json",
    ...(GATEWAY_KEY ? { "X-Admin-Gateway-Key": GATEWAY_KEY } : {}),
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
    throw new Error(data.detail || `Request failed (${response.status})`);
  }

  return data;
}
