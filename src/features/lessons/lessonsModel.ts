import type { Lesson } from "../../api/types";
import { formatWhen } from "../../lib/time";

/** "today 09:30", "yesterday 16:12", "28 Nov". */
function when(iso: string, now: Date): string {
  const w = formatWhen(iso, now);
  if (/^\d\d:\d\d$/.test(w)) return `today ${w}`;
  return w.startsWith("Yesterday") ? w.replace("Yesterday", "yesterday") : w;
}

export function lessonItems(lessons: Lesson[], now: Date) {
  return lessons
    .map((l) => ({
      id: l.id,
      heading: l.heading,
      text: l.text,
      repo: l.repo,
      source: l.undone_at ? `Undone ${when(l.undone_at, now)}` : `Learned ${when(l.written_at, now)}`,
      undone: l.undone_at !== null,
      canUndo: l.undone_at === null,
      at: l.written_at,
    }))
    .sort((a, b) => Number(a.undone) - Number(b.undone) || b.at.localeCompare(a.at))
    .map(({ at: _at, ...rest }) => rest);
}

/** Backticked spans become code; an unmatched backtick stays text. */
export type TextPart = { text: string } | { code: string };

export function splitCode(text: string): TextPart[] {
  const parts = text.split("`");
  if (parts.length % 2 === 0) return [{ text }];
  return parts.flatMap((p, i): TextPart[] => (p === "" ? [] : i % 2 ? [{ code: p }] : [{ text: p }]));
}
