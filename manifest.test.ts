// @vitest-environment node
// The web app manifest that makes "Install app" in Chrome and Edge show the mergewise icon.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const root = import.meta.dirname;
const publicDir = resolve(root, "public");

type Icon = { src: string; sizes: string; type: string; purpose?: string };
type Manifest = Record<string, unknown> & { icons: Icon[] };

const manifest = (): Manifest => JSON.parse(readFileSync(resolve(publicDir, "manifest.webmanifest"), "utf8"));

/** Width, height and color type from a PNG's IHDR chunk. */
function pngInfo(file: string) {
  const b = readFileSync(file);
  expect(b.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  expect(b.toString("latin1", 12, 16)).toBe("IHDR");
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
}

/** The keywords of every text chunk (tEXt, zTXt, iTXt) in a PNG. */
function pngTextChunks(file: string) {
  const b = readFileSync(file);
  const found: string[] = [];
  for (let at = 8; at + 8 <= b.length; ) {
    const len = b.readUInt32BE(at);
    const type = b.toString("latin1", at + 4, at + 8);
    if (type === "tEXt" || type === "zTXt" || type === "iTXt") found.push(type);
    at += 12 + len;
  }
  return found;
}

test("the manifest names the app and opens it standalone at the root", () => {
  expect(manifest()).toMatchObject({
    name: "mergewise",
    short_name: "mergewise",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
  });
});

test("the manifest's colors come from the slate palette", () => {
  const css = readFileSync(resolve(root, "src/ui/tokens.css"), "utf8");
  const { theme_color, background_color } = manifest() as { theme_color: string; background_color: string };
  for (const c of [theme_color, background_color]) {
    expect(c).toMatch(/^#[0-9a-f]{6}$/);
    expect(css).toContain(c);
  }
});

test("the manifest lists a 192 and a 512 icon, and a separate 512 maskable icon", () => {
  const icons = manifest().icons;
  const any = icons.filter((i) => (i.purpose ?? "any") === "any").map((i) => i.sizes);
  const maskable = icons.filter((i) => i.purpose === "maskable").map((i) => i.sizes);
  expect(any).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(maskable).toEqual(["512x512"]);
  expect(icons.every((i) => i.purpose === undefined || i.purpose === "any" || i.purpose === "maskable")).toBe(true);
});

test("every icon file exists, is a PNG of the listed size, and carries no text metadata", () => {
  for (const icon of manifest().icons) {
    const file = resolve(publicDir, icon.src.replace(/^\//, ""));
    expect(existsSync(file), icon.src).toBe(true);
    expect(icon.type).toBe("image/png");
    const { width, height } = pngInfo(file);
    expect(`${width}x${height}`).toBe(icon.sizes);
    expect(pngTextChunks(file), icon.src).toEqual([]);
  }
});

test("the maskable icon is full-bleed: no transparency for the mask to fill", () => {
  const icon = manifest().icons.find((i) => i.purpose === "maskable")!;
  // color type 2 is RGB without alpha
  expect(pngInfo(resolve(publicDir, icon.src.replace(/^\//, ""))).colorType).toBe(2);
});

test("the touch icon carries no text metadata either", () => {
  expect(pngTextChunks(resolve(publicDir, "apple-touch-icon.png"))).toEqual([]);
});

test("index.html links the manifest from the root", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
});
