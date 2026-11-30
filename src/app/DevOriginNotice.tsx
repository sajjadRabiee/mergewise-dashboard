/**
 * Development builds run on the dev server's origin (localhost:5173), which every local Vite project shares:
 * another project's code there could read the saved token. Say so; the supported setup is the dashboard
 * served by the mergewise service on its own origin.
 */
export function DevOriginNotice({ dev = import.meta.env.DEV }: { dev?: boolean }) {
  if (!dev) return null;
  return (
    <p role="note" className="rounded-control border border-dashed border-rule px-2.5 py-2 text-xs text-ink-3">
      <b className="font-semibold text-ink-2">Development origin.</b> Other local dev servers can share it and read the
      saved token; for everyday use, open the dashboard the mergewise service serves.
    </p>
  );
}
