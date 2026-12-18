import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { srgb, contrast } = createRequire(import.meta.url)("./computed-colors.cjs");

test("contrast reads computed rgb() and color(srgb) channels on their own scales", () => {
  assert.deepEqual(srgb("rgb(255, 0, 51)"), [1, 0, 0.2]);
  assert.deepEqual(srgb("rgba(255, 255, 255, 1)"), [1, 1, 1]);
  assert.deepEqual(srgb("color(srgb 0.847059 0.903922 0.994118)"), [0.847059, 0.903922, 0.994118]);
  assert.equal(contrast("color(srgb 1 1 1)", "rgb(0, 0, 0)"), 21);
  // The light selected hover from color-mix() matches its rounded rgb() value.
  assert.ok(Math.abs(contrast("color(srgb 0.847059 0.903922 0.994118)", "rgb(216, 231, 254)") - 1) < 0.01);
  assert.ok(Math.abs(contrast("rgb(16, 98, 211)", "rgb(229, 239, 255)") - 4.89) < 0.01);
});

test("contrast fails on translucent or unsupported colors instead of passing", () => {
  for (const color of ["rgba(0, 0, 0, 0)", "rgb(0 0 0 / 50%)", "color(srgb 1 1 1 / 0.5)"])
    assert.throws(() => contrast(color, "rgb(255, 255, 255)"), /opaque/);
  for (const color of ["oklch(0.5 0.1 200)", "color(display-p3 1 1 1)", "transparent", ""])
    assert.throws(() => contrast(color, "rgb(255, 255, 255)"), /Unsupported color format/);
});
