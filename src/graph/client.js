import { getGraphToken } from "./auth.js";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

export async function graphFetch(path, { method = "GET", body, headers = {}, raw = false } = {}) {
  const token = await getGraphToken();
  const url = path.startsWith("http") ? path : `${GRAPH_BASE}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Graph API ${method} ${url} failed: ${res.status} ${res.statusText} ${text}`);
  }

  if (raw) return res;
  if (res.status === 204) return null;
  return res.json();
}
