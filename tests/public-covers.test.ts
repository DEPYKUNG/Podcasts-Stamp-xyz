import assert from "node:assert/strict";
import test from "node:test";
import { queryPublicCovers } from "../lib/public-cover-query.ts";

const dependencies = {
  isCategory: (value: unknown): value is "字体为主" => value === "字体为主",
  seedYearById: {},
};

const coverRow = (id: string, issue: string) => ({
  id,
  title: `节目 ${id}`,
  author: `主播 ${id}`,
  category: "字体为主",
  image: `https://image.xyzcdn.net/${id}.jpg`,
  accent: "#b74735",
  issue,
  url: `https://www.xiaoyuzhoufm.com/podcast/${id}`,
  note: `设计说明 ${id}`,
  published_at: "2026-07-27T00:00:00.000Z",
});

function fakeDatabase(itemRows: unknown[], featuredRows: unknown[]) {
  const calls: { sql: string; binds: unknown[] }[] = [];
  const db = {
    prepare(sql: string) {
      let binds: unknown[] = [];
      const statement = {
        bind(...values: unknown[]) {
          binds = values;
          return statement;
        },
        async all() {
          calls.push({ sql, binds });
          return { results: sql.includes("FROM featured_covers") ? featuredRows : itemRows };
        },
      };
      return statement;
    },
  } as unknown as D1Database;
  return { db, calls };
}

test("shared public query only reads published covers and preserves featured slot order", async () => {
  const rows = [coverRow("published-1", "NO. 001"), coverRow("published-2", "NO. 002")];
  const featured = [
    coverRow("featured-3", "NO. 003"),
    coverRow("featured-1", "NO. 001"),
    coverRow("featured-4", "NO. 004"),
    coverRow("featured-2", "NO. 002"),
  ];
  const { db, calls } = fakeDatabase(rows, featured);

  const result = await queryPublicCovers(db, { category: "字体为主", q: "节目", limit: 50, offset: 0 }, dependencies);

  assert.deepEqual(result.items.map((item) => item.id), ["published-1", "published-2"]);
  assert.deepEqual(result.featuredItems.map((item) => item.id), ["featured-3", "featured-1", "featured-4", "featured-2"]);
  assert.equal(calls.length, 2);
  for (const call of calls) assert.match(call.sql, /WHERE c\.is_published = 1/);
  assert.match(calls[0].sql, /ROW_NUMBER\(\) OVER \(ORDER BY c\.published_at ASC, c\.sort_order ASC, p\.id ASC\)/);
  assert.match(calls[0].sql, /LIMIT \? OFFSET \?/);
  assert.deepEqual(calls[0].binds, ["字体为主", "%节目%", "%节目%", "%节目%", 50, 0]);
  assert.match(calls[1].sql, /ORDER BY f\.slot/);
});

test("shared public query returns no featured section unless exactly four valid unique covers exist", async () => {
  const duplicate = coverRow("same", "NO. 001");
  const { db } = fakeDatabase([], [duplicate, duplicate, coverRow("two", "NO. 002"), coverRow("three", "NO. 003")]);
  const result = await queryPublicCovers(db, {}, dependencies);
  assert.deepEqual(result, { items: [], featuredItems: [] });
});

test("shared public query supports a real empty album without seed fallback", async () => {
  const { db, calls } = fakeDatabase([], []);
  const result = await queryPublicCovers(db, {}, dependencies);
  assert.deepEqual(result, { items: [], featuredItems: [] });
  assert.doesNotMatch(calls[0].sql, /LIMIT \? OFFSET \?/);
});
