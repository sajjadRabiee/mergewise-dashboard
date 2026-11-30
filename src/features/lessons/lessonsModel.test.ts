import { expect, test } from "vitest";
import { lessonItems, splitCode } from "./lessonsModel";
import { fixtures } from "../../test/fixtures";

const now = new Date("2026-11-30T10:00:30Z");

test("an active lesson", () => {
  expect(lessonItems(fixtures.lessons, now)[0]).toEqual({
    id: 17,
    heading: "Retries",
    text: "In acme/cli, retries go through `with_backoff()`; flag a bare loop, not a missing jitter.",
    repo: "acme/cli",
    source: "Learned today 09:30",
    undone: false,
    canUndo: true,
  });
});

test("undone lessons sort last and cannot be undone again", () => {
  const [l] = fixtures.lessons;
  const items = lessonItems(
    [{ ...l!, id: 18, undone_at: "2026-11-28T09:00:00Z" }, { ...l!, id: 16, written_at: "2026-11-29T16:12:00Z" }, l!],
    now,
  );
  expect(items.map((i) => i.id)).toEqual([17, 16, 18]);
  expect(items[1]!.source).toBe("Learned yesterday 16:12");
  expect(items[2]).toMatchObject({ undone: true, canUndo: false, source: "Undone 28 Nov" });
});

test("splitCode", () => {
  expect(splitCode("a `b` c")).toEqual([{ text: "a " }, { code: "b" }, { text: " c" }]);
  expect(splitCode("no code")).toEqual([{ text: "no code" }]);
  expect(splitCode("odd `tick")).toEqual([{ text: "odd `tick" }]);
});
