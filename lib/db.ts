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
  `CREATE TABLE IF NOT EXISTS admin_login_attempts (scope TEXT NOT NULL,window_start INTEGER NOT NULL,attempt_count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(scope,window_start))`,
  `CREATE INDEX IF NOT EXISTS admin_login_attempts_window_idx ON admin_login_attempts(window_start)`,
  `CREATE TABLE IF NOT EXISTS featured_covers (slot INTEGER PRIMARY KEY CHECK(slot BETWEEN 1 AND 4),podcast_id TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS volumes (id TEXT PRIMARY KEY,volume_number INTEGER UNIQUE,title TEXT NOT NULL,introduction TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),is_visible INTEGER NOT NULL DEFAULT 1,published_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS volume_members (volume_id TEXT NOT NULL,podcast_id TEXT NOT NULL,position INTEGER NOT NULL,featured_slot INTEGER CHECK(featured_slot BETWEEN 1 AND 4),PRIMARY KEY(volume_id,podcast_id),UNIQUE(volume_id,position),UNIQUE(volume_id,featured_slot))`,
  `CREATE INDEX IF NOT EXISTS volume_members_podcast_idx ON volume_members(podcast_id)`,
  `CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY,value TEXT)`,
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
  await seedFeaturedCovers(db);
  await seedFirstVolume(db, now);
  return db;
}

async function seedFeaturedCovers(db: D1Database) {
  const count = await db.prepare(`SELECT COUNT(*) AS n FROM featured_covers`).first<{ n: number }>();
  if (count?.n) return;
  const published = await db.prepare(`SELECT podcast_id FROM curations WHERE is_published=1 ORDER BY published_at ASC,sort_order ASC,podcast_id ASC LIMIT 4`).all<{ podcast_id: string }>();
  if (published.results?.length) {
    await db.batch(published.results.map((row, index) => db.prepare(`INSERT OR IGNORE INTO featured_covers(slot,podcast_id) VALUES(?,?)`).bind(index + 1, row.podcast_id)));
  }
}

async function seedFirstVolume(db: D1Database, now: string) {
  const count = await db.prepare(`SELECT COUNT(*) AS n FROM volumes`).first<{ n: number }>();
  if (count?.n) return;
  const published = await db.prepare(`SELECT podcast_id FROM curations WHERE is_published=1 ORDER BY published_at ASC,sort_order ASC,podcast_id ASC`).all<{ podcast_id: string }>();
  if ((published.results?.length ?? 0) < 4) return;
  const featured = await db.prepare(`SELECT slot,podcast_id FROM featured_covers ORDER BY slot`).all<{ slot: number; podcast_id: string }>();
  const featuredSlots = new Map((featured.results ?? []).map((row) => [row.podcast_id, row.slot]));
  await db.batch([
    db.prepare(`INSERT INTO volumes(id,volume_number,title,introduction,status,is_visible,published_at,created_at,updated_at) VALUES('volume-1',1,'第一卷','收录小宇宙上那些让人眼前一亮，想要多看几眼的播客封面。','published',1,?,?,?)`).bind(now,now,now),
    ...published.results!.map((row, index) => db.prepare(`INSERT INTO volume_members(volume_id,podcast_id,position,featured_slot) VALUES('volume-1',?,?,?)`).bind(row.podcast_id,index+1,featuredSlots.get(row.podcast_id)??null)),
    db.prepare(`INSERT INTO site_settings(key,value) VALUES('current_volume_id','volume-1') ON CONFLICT(key) DO UPDATE SET value=excluded.value`),
  ]);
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

export async function consumeAdminLoginAttempt(
  db: D1Database,
  clientId: string,
  now = Date.now(),
): Promise<{ allowed: boolean; retryAfter: number }> {
  const windowSeconds = 15 * 60;
  const windowStart = Math.floor(now / 1000 / windowSeconds) * windowSeconds;
  const retryAfter = Math.max(1, windowStart + windowSeconds - Math.floor(now / 1000));
  const scopes = [[`ip:${clientId}`, 5] as const, ["global", 100] as const];
  const cutoff = windowStart - windowSeconds * 4;
  const results = await db.batch([
    db.prepare(`DELETE FROM admin_login_attempts WHERE window_start<?`).bind(cutoff),
    ...scopes.flatMap(([scope]) => [
    db.prepare(`INSERT INTO admin_login_attempts(scope,window_start,attempt_count) VALUES(?,?,1) ON CONFLICT(scope,window_start) DO UPDATE SET attempt_count=attempt_count+1`).bind(scope, windowStart),
    db.prepare(`SELECT attempt_count FROM admin_login_attempts WHERE scope=? AND window_start=?`).bind(scope, windowStart),
    ]),
  ]);
  const counts = [results[2], results[4]].map((result) => {
    const row = (result.results?.[0] ?? {}) as { attempt_count?: number };
    return Number(row.attempt_count ?? 0);
  });
  return { allowed: counts.every((count, index) => count <= scopes[index][1]), retryAfter };
}
