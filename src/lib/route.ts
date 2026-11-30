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
