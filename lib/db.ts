import { env } from "cloudflare:workers";
import { seedCovers } from "./covers";
import { CATEGORIES } from "./types";

const LEGACY_CATEGORIES = ["文化", "生活", "社会", "叙事"];

export type RuntimeEnv = { DB?: D1Database; ADMIN_EMAIL?: string; ADMIN_TOKEN?: string };

export function runtimeEnv(): RuntimeEnv { return env as unknown as RuntimeEnv; }
export function database(): D1Database { const db = runtimeEnv().DB; if (!db) throw new Error("D1_UNAVAILABLE"); return db; }

const statements = [
  `CREATE TABLE IF NOT EXISTS podcasts (id TEXT PRIMARY KEY,title TEXT NOT NULL,author TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',category TEXT,url TEXT NOT NULL,discovered_at TEXT NOT NULL,refreshed_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'candidate')`,
  `CREATE TABLE IF NOT EXISTS podcast_images (podcast_id TEXT PRIMARY KEY,url TEXT NOT NULL,source_type TEXT NOT NULL DEFAULT 'public_page',width INTEGER,height INTEGER,format TEXT,verified_at TEXT NOT NULL,is_valid INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS curations (podcast_id TEXT PRIMARY KEY,is_published INTEGER NOT NULL DEFAULT 0,issue TEXT,category TEXT,design_note TEXT NOT NULL DEFAULT '',accent TEXT NOT NULL DEFAULT '#b74735',sort_order INTEGER NOT NULL DEFAULT 9999,published_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS curations_published_sort_idx ON curations(is_published, sort_order)`,
];

export async function ensureDatabase() {
  const db = database();
  await db.batch(statements.map((sql) => db.prepare(sql)));
  const now = new Date().toISOString();
  for (const cover of seedCovers) {
    await db.batch([
      db.prepare(`INSERT INTO podcasts(id,title,author,description,category,url,discovered_at,refreshed_at,status) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(cover.id,cover.title,cover.author,"",cover.category,cover.url,now,now,"published"),
      db.prepare(`INSERT INTO podcast_images(podcast_id,url,source_type,verified_at,is_valid) VALUES(?,?,?,?,1) ON CONFLICT(podcast_id) DO NOTHING`).bind(cover.id,cover.image,"seed",now),
      db.prepare(`INSERT INTO curations(podcast_id,is_published,issue,category,design_note,accent,sort_order,published_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(podcast_id) DO NOTHING`).bind(cover.id,1,cover.issue,cover.category,cover.note,cover.accent,Number(cover.issue.slice(-3)),now),
    ]);
  }
  await migrateLegacyCategories(db);
  return db;
}

// 分类从题材维度（文化/生活/社会/叙事）迁移到设计语言维度。
// seed 的 12 条按新归类精确改写；其余仍持有旧值的记录兜底到第一类，待后台复核。
export async function migrateLegacyCategories(db: D1Database) {
  const placeholders = LEGACY_CATEGORIES.map(() => "?").join(",");
  const stale = await db
    .prepare(`SELECT COUNT(*) AS n FROM curations WHERE category IN (${placeholders})`)
    .bind(...LEGACY_CATEGORIES)
    .first<{ n: number }>();
  if (!stale?.n) return;
  await db.batch([
    ...seedCovers.flatMap((cover) => [
      db.prepare(`UPDATE curations SET category=? WHERE podcast_id=? AND category IN (${placeholders})`).bind(cover.category, cover.id, ...LEGACY_CATEGORIES),
      db.prepare(`UPDATE podcasts SET category=? WHERE id=? AND category IN (${placeholders})`).bind(cover.category, cover.id, ...LEGACY_CATEGORIES),
    ]),
    db.prepare(`UPDATE curations SET category=? WHERE category IN (${placeholders})`).bind(CATEGORIES[0], ...LEGACY_CATEGORIES),
    db.prepare(`UPDATE podcasts SET category=? WHERE category IN (${placeholders})`).bind(CATEGORIES[0], ...LEGACY_CATEGORIES),
  ]);
}
