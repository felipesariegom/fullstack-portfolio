let csrfToken = "";
async function csrf() {
  const response = await fetch("/api/v1/auth/csrf/", {
    credentials: "same-origin",
  });
  if (!response.ok)
    throw new Error(
      "La API no está disponible. Usa la demo o inicia el backend.",
    );
  const data = await response.json();
  csrfToken = data.csrfToken;
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = options.method || "GET";
  if (method !== "GET") await csrf();
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  if (method !== "GET") headers.set("X-CSRFToken", csrfToken);
  const response = await fetch("/api/v1/" + path, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (!response.ok) {
    const data = await response
      .json()
      .catch(() => ({ detail: "No se pudo completar la solicitud." }));
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : Object.entries(data)
            .map(([k, v]) => k + ": " + String(v))
            .join(" · "),
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
export async function list<T>(path: string): Promise<T[]> {
  const data = await api<{ results: T[]; next: string | null }>(path);
  const results = [...data.results];
  let next = data.next;
  while (next) {
    const url = new URL(next, window.location.origin);
    const page = await api<{ results: T[]; next: string | null }>(
      url.pathname.replace("/api/v1/", "") + url.search,
    );
    results.push(...page.results);
    next = page.next;
  }
  return results;
}
