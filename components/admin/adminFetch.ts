// The admin screens that still load in the browser call the admin APIs with this: the session
// cookie, plus the token the sign-in kept in this browser (until phase 8 of docs/ADMIN-REDESIGN.md).
export type AdminFetcher = (url: string, options?: RequestInit) => Promise<Response>;

export const adminFetch: AdminFetcher = (url, options = {}) => {
  let token = "";
  try {
    token = localStorage.getItem("surveyor_session") || localStorage.getItem("surveyor_auth_token") || "";
  } catch {
    // storage blocked: the cookie alone
  }
  const headers = new Headers(options.headers || {});
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...options, credentials: "include", headers });
};
