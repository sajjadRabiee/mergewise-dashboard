import { useNow } from "../../lib/useNow";
import { Button } from "../../ui/Button";
import { Note } from "../../ui/Note";
import { PageHead, Panel } from "../../ui/Panel";
import { lessonItems, splitCode } from "./lessonsModel";
import { useLessons } from "./useLessons";

export function LessonsView() {
  const now = useNow(60_000);
  const { lessons, undo } = useLessons();
  const items = lessons.data ? lessonItems(lessons.data, now) : [];
  return (
    <section aria-labelledby="h-lessons">
      <PageHead
        title="Lessons"
        intro="Rules the reviewer learned from replies to its comments. Undo one and the reviewer stops applying it."
      />
      {lessons.isError && (
        <Note tone="red" role="alert">
          {lessons.error.message}
        </Note>
      )}
      {lessons.isSuccess && items.length === 0 && (
        <Panel className="px-[18px] py-6 text-ink-2">
          No lessons yet. mergewise learns when authors reply to its comments.
        </Panel>
      )}
      {items.length > 0 && (
        <Panel>
          {items.map((l) => (
            <div
              key={l.id}
              className={`grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-t border-rule px-[18px] py-4 first:border-t-0 ${l.undone ? "opacity-60" : ""}`}
            >
              <div>
                <h3 className="text-[15px] font-bold">{l.heading}</h3>
                <p className={`mt-1 max-w-[72ch] ${l.undone ? "line-through decoration-ink-3" : ""}`}>
                  {splitCode(l.text).map((p, i) => ("code" in p ? <code key={i}>{p.code}</code> : <span key={i}>{p.text}</span>))}
                </p>
                <div className="mt-1.5 text-[13px] text-ink-2">
                  {l.source}
                  {l.repo && (
                    <>
                      {" "}
                      in <code>{l.repo}</code>
                    </>
                  )}
                </div>
                {undo.error && undo.variables === l.id && (
                  <div className="mt-1 text-[13px] text-st-red" role="alert">
                    {undo.error.message}
                  </div>
                )}
              </div>
              <div>
                {l.canUndo && (
                  <Button size="sm" onClick={() => undo.mutate(l.id)} disabled={undo.isPending && undo.variables === l.id}>
                    Undo
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Panel>
      )}
    </section>
  );
}
