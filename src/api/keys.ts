/** TanStack Query keys, shared so the event stream can invalidate what a view shows. */
export const keys = {
  state: ["state"] as const,
  health: ["health"] as const,
  changeRequests: ["change-requests"] as const,
  reviews: ["reviews"] as const,
  review: (id: number) => ["reviews", id] as const,
  reviewLog: (id: number) => ["reviews", id, "log"] as const,
  connections: ["connections"] as const,
  repos: (id: string, query: string) => ["connections", id, "repos", query] as const,
  settings: ["settings"] as const,
  lessons: ["lessons"] as const,
};
