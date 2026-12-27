import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { clips } from "@/app/film/loan-clips";
import { screens } from "@/app/film/screens";

const root = "apps/yaani/public/";

test.each(clips)("$title has a 15-second caption track and a still for readers", ({ asset, screen }) => {
  const file = root + asset;
  expect(existsSync(file + ".mp4")).toBe(true);
  expect(existsSync(file + ".jpg")).toBe(true);
  expect(existsSync(root + "screens/" + screen + ".png")).toBe(true);
  const text = readFileSync(file + ".en.vtt", "utf8");
  expect(text).toMatch(/^WEBVTT\n\n00:00:00\.000/);
  expect(text.trim().split("\n\n").at(-1)).toContain("--> 00:00:15.000");
});

test.each(Object.values(screens))("%s is a local still in the gallery", (file, width, height) => {
  const bytes = readFileSync(root + "screens/" + file);
  if (file.endsWith(".jpg")) {
    expect(bytes.readUInt16BE(0)).toBe(0xffd8);
    expect(bytes.readUInt16BE(bytes.length - 2)).toBe(0xffd9);
  } else {
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([width, height]);
  }
});
