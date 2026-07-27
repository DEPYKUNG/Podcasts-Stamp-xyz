CREATE TABLE IF NOT EXISTS featured_covers (
  slot INTEGER PRIMARY KEY CHECK(slot BETWEEN 1 AND 4),
  podcast_id TEXT NOT NULL UNIQUE
);--> statement-breakpoint
INSERT OR IGNORE INTO featured_covers(slot,podcast_id)
SELECT ROW_NUMBER() OVER (ORDER BY published_at ASC,sort_order ASC,podcast_id ASC),podcast_id
FROM curations
WHERE is_published=1
ORDER BY published_at ASC,sort_order ASC,podcast_id ASC
LIMIT 4;
