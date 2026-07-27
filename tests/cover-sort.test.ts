import assert from "node:assert/strict";
import test from "node:test";
import { sortCovers } from "../lib/cover-sort.ts";
import type { Cover } from "../lib/types.ts";

const cover = (issue: string, title: string, category: Cover["category"], published_at: string): Cover => ({
  id: issue,
  issue,
  title,
  category,
  published_at,
  author: "",
  image: "",
  accent: "#000000",
  year: 2026,
  url: "",
  note: "",
});

const covers = [
  cover("NO. 010", "Beta", "影像人像", "2026-01-02T00:00:00Z"),
  cover("NO. 002", "Alpha", "字体为主", "2026-01-03T00:00:00Z"),
  cover("NO. 001", "Gamma", "插画手绘", "2026-01-01T00:00:00Z"),
];

test("album sort preserves numeric collection order", () => {
  assert.deepEqual(sortCovers(covers, "collected").map((item) => item.issue), ["NO. 001", "NO. 002", "NO. 010"]);
});

test("album sort supports latest, title, and design language", () => {
  assert.deepEqual(sortCovers(covers, "latest").map((item) => item.issue), ["NO. 002", "NO. 010", "NO. 001"]);
  assert.deepEqual(sortCovers(covers, "title").map((item) => item.title), ["Alpha", "Beta", "Gamma"]);
  assert.deepEqual(sortCovers(covers, "category").map((item) => item.category), ["插画手绘", "影像人像", "字体为主"]);
});

test("album sort never mutates the API result", () => {
  const original = covers.map((item) => item.issue);
  sortCovers(covers, "latest");
  assert.deepEqual(covers.map((item) => item.issue), original);
});
