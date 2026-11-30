import { hrefFor } from "../../lib/route";
import { useHashRoute } from "../../lib/useHashRoute";
import { useNow } from "../../lib/useNow";
import { LinkButton } from "../../ui/Button";
import { Note } from "../../ui/Note";
import { PageHead, Panel } from "../../ui/Panel";
import { AddConnection } from "./AddConnection";
import { ConnectionCard } from "./ConnectionCard";
import { useConnections } from "./useConnections";

export function ConnectionsView() {
  const route = useHashRoute();
  const now = useNow(30_000);
  const q = useConnections();
  return (
    <section aria-labelledby="h-connections">
      <PageHead
        title="Connections"
        intro="Each connection is one account on GitHub or GitLab. Tokens are stored in your system keyring and are never shown again."
      >
        {!route.add && (
          <LinkButton variant="primary" href={hrefFor({ view: "connections", add: true })}>
            Add connection
          </LinkButton>
        )}
      </PageHead>
      {route.add && (
        <AddConnection
          onDone={() => {
            location.hash = hrefFor({ view: "connections" });
          }}
        />
      )}
      {q.isError && (
        <Note tone="red" role="alert">
          {q.error.message}
        </Note>
      )}
      {q.isSuccess && q.data.length === 0 && !route.add && (
        <Panel className="px-[18px] py-6 text-ink-2">
          No connections yet. Add a GitHub or GitLab token so mergewise can find the reviews you are asked for.
        </Panel>
      )}
      <div className="grid gap-3">
        {q.data?.map((c) => (
          <ConnectionCard key={c.id} c={c} now={now} />
        ))}
      </div>
    </section>
  );
}
