const ADMIN_TOKEN_KEY = "dixa_admin_token";
const MEMBER_TOKEN_KEY = "dixa_member_token";

// Set VITE_API_URL on Cloudflare Pages (e.g. https://dixa-api.onrender.com)
// Leave empty locally or when backend serves dist/ on the same domain.
export const API_BASE = String(import.meta.env?.VITE_API_URL || "").replace(/\/+$/, "");

export function resolveApiUrl(path = "") {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (API_BASE && path.startsWith("/api/")) return `${API_BASE}${path}`;
  return path;
}

export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function getMemberToken() {
  try {
    return localStorage.getItem(MEMBER_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setMemberToken(token) {
  try {
    if (token) localStorage.setItem(MEMBER_TOKEN_KEY, token);
    else localStorage.removeItem(MEMBER_TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const url = path.startsWith("/api/") ? `${API_BASE}${path}` : path;
  const res = await fetch(url, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

// Public APIs
export const fetchSiteRemote = () => request("/api/site");
export const submitNewsletter = (email) => request("/api/newsletter", { method: "POST", body: { email } });
export const submitContact = (payload) => request("/api/contact", { method: "POST", body: payload });

// Payments (Razorpay UPI / Cards / Netbanking / Wallets)
export const fetchPaymentConfig = () => request("/api/payments/config");
export const createPaymentOrder = (payload) =>
  request("/api/payments/create-order", { method: "POST", body: payload });
export const verifyPayment = (payload) =>
  request("/api/payments/verify", { method: "POST", body: payload });
export const fetchMembershipMe = () => {
  const token = getMemberToken();
  if (!token) return Promise.resolve({ active: false, member: null });
  return request("/api/membership/me", { token }).catch(() => ({ active: false, member: null }));
};

// Admin Auth & CMS
export const adminLogin = (email, password) =>
  request("/api/auth/login", { method: "POST", body: { email, password } });
export const adminMe = (token) => request("/api/auth/me", { token });
export const changeAdminPassword = (payload, token) =>
  request("/api/admin/change-password", { method: "POST", body: payload, token });
export const saveSiteRemote = (data, token) =>
  request("/api/site", { method: "PUT", body: { data }, token });

export const uploadFileRemote = (file, token) => {
  const form = new FormData();
  form.append("file", file);
  return request("/api/upload", { method: "POST", body: form, token });
};

export const fetchAdminOverview = (token) => request("/api/admin/overview", { token });
export const updateMessageStatus = (id, status, token) =>
  request(`/api/admin/messages/${id}`, { method: "PATCH", body: { status }, token });
export const deleteMessageRemote = (id, token) =>
  request(`/api/admin/messages/${id}`, { method: "DELETE", token });

let rzpPromise = null;
export function loadRazorpayScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (rzpPromise) return rzpPromise;
  rzpPromise = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      rzpPromise = null;
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return rzpPromise;
}
