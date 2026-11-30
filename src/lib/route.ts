export const VIEWS = ["overview", "queue", "reviews", "connections", "lessons", "settings"] as const;
export type View = (typeof VIEWS)[number];
export type Route = { view: View; reviewId?: number; add?: boolean };

export function parseRoute(hash: string): Route {
  const [head = "", arg] = hash.replace(/^#\/?/, "").split("/");
  const view = (VIEWS as readonly string[]).includes(head) ? (head as View) : "overview";
  if (view === "reviews" && arg && /^\d+$/.test(arg)) return { view, reviewId: Number(arg) };
  if (view === "connections" && arg === "add") return { view, add: true };
  return { view };
}

export function hrefFor(r: Route): string {
  if (r.view === "reviews" && r.reviewId !== undefined) return `#reviews/${r.reviewId}`;
  if (r.view === "connections" && r.add) return "#connections/add";
  return `#${r.view}`;
}

/**
 * The app routes on the hash (/#reviews/41). The service serves index.html for any path, so a pasted path
 * deep link (/reviews/41) also loads the app: turn it into the hash route. A hash already present wins.
 * Returns the URL to replace the current one with, or null when it is already canonical.
 */
export function canonicalLocation(pathname: string, hash: string): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (hash && hash !== "#") return path === "/" ? null : `/${hash}`;
  if (path === "/") return null;
  const route = parseRoute(`#${path.slice(1)}`);
  const known = (VIEWS as readonly string[]).includes(path.slice(1).split("/")[0] ?? "");
  return known ? `/${hrefFor(route)}` : "/";
}
