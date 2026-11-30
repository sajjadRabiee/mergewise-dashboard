// @vitest-environment node
import { expect, test } from "vitest";
import config from "./vite.config";

const FRAME = { "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'" };

test("the dev and preview servers refuse to be framed", () => {
  expect(config.server?.headers).toMatchObject(FRAME);
  expect(config.preview?.headers).toMatchObject(FRAME);
});

test("the dev proxy defaults to the service's default port", () => {
  const target = (config.server?.proxy as Record<string, { target: string }>)["/api"]!.target;
  expect(target).toBe(process.env.MERGEWISE_API_URL ?? "http://127.0.0.1:8766");
});

test("assets load from the root, so the core's fallback can serve any deep link", () => {
  expect(config.base).toBe("/");
});
