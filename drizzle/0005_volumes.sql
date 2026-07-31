CREATE TABLE IF NOT EXISTS volumes (
  id TEXT PRIMARY KEY,
  volume_number INTEGER UNIQUE,
  title TEXT NOT NULL,
  introduction TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  is_visible INTEGER NOT NULL DEFAULT 1,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS volume_members (
  volume_id TEXT NOT NULL,
  podcast_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  featured_slot INTEGER CHECK(featured_slot BETWEEN 1 AND 4),
  PRIMARY KEY(volume_id,podcast_id),
  UNIQUE(volume_id,position),
  UNIQUE(volume_id,featured_slot)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS volume_members_podcast_idx ON volume_members(podcast_id);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY,value TEXT);--> statement-breakpoint
INSERT INTO volumes(id,volume_number,title,introduction,status,is_visible,published_at,created_at,updated_at)
SELECT 'volume-1',1,'第一卷','收录小宇宙上那些让人眼前一亮，想要多看几眼的播客封面。','published',1,datetime('now'),datetime('now'),datetime('now')
WHERE NOT EXISTS(SELECT 1 FROM volumes) AND (SELECT COUNT(*) FROM curations WHERE is_published=1)>=4;--> statement-breakpoint
INSERT OR IGNORE INTO volume_members(volume_id,podcast_id,position,featured_slot)
SELECT 'volume-1',c.podcast_id,ROW_NUMBER() OVER (ORDER BY c.published_at ASC,c.sort_order ASC,c.podcast_id ASC),f.slot
FROM curations c LEFT JOIN featured_covers f ON f.podcast_id=c.podcast_id
WHERE c.is_published=1 AND EXISTS(SELECT 1 FROM volumes WHERE id='volume-1');--> statement-breakpoint
INSERT INTO site_settings(key,value)
SELECT 'current_volume_id','volume-1' WHERE EXISTS(SELECT 1 FROM volumes WHERE id='volume-1')
ON CONFLICT(key) DO NOTHING;
