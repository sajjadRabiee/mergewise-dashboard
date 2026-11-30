/** Where the dashboard finds the service. `baseUrl` "" means the same origin (served by core, or the dev proxy). */
export type Auth = { baseUrl: string; token: string };

const KEY = "mergewise.auth";

export function loadAuth(storage: Storage): Auth | null {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<Auth>;
    if (typeof v.token !== "string" || !v.token || typeof v.baseUrl !== "string") return null;
    return { baseUrl: v.baseUrl, token: v.token };
  } catch {
    return null;
  }
}

export function saveAuth(storage: Storage, auth: Auth): void {
  try {
    storage.setItem(KEY, JSON.stringify(auth));
  } catch {
    // Storage can be unavailable (private mode); the session still works until reload.
  }
}

export function clearAuth(storage: Storage): void {
  try {
    storage.removeItem(KEY);
  } catch {
    // see saveAuth
  }
}
