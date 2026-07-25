import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const podcasts = sqliteTable("podcasts", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  description: text("description").notNull().default(""),
  category: text("category"),
  url: text("url").notNull(),
  discoveredAt: text("discovered_at").notNull(),
  refreshedAt: text("refreshed_at").notNull(),
  status: text("status").notNull().default("candidate"),
});

export const podcastImages = sqliteTable("podcast_images", {
  podcastId: text("podcast_id").primaryKey(),
  url: text("url").notNull(),
  sourceType: text("source_type").notNull().default("public_page"),
  width: integer("width"),
  height: integer("height"),
  format: text("format"),
  verifiedAt: text("verified_at").notNull(),
  isValid: integer("is_valid", { mode: "boolean" }).notNull().default(true),
});

export const curations = sqliteTable("curations", {
  podcastId: text("podcast_id").primaryKey(),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(false),
  issue: text("issue"),
  category: text("category"),
  designNote: text("design_note").notNull().default(""),
  accent: text("accent").notNull().default("#b74735"),
  sortOrder: integer("sort_order").notNull().default(9999),
  publishedAt: text("published_at"),
});

export const crawlRuns = sqliteTable("crawl_runs", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  status: text("status").notNull(),
  cursor: text("cursor"),
  requestCount: integer("request_count").notNull().default(0),
  addedCount: integer("added_count").notNull().default(0),
  updatedCount: integer("updated_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  errorSummary: text("error_summary"),
});

export const ingestNonces = sqliteTable("ingest_nonces", {
  bodyHash: text("body_hash").primaryKey(),
  receivedAt: text("received_at").notNull(),
});

export const podcastTitleIndex = uniqueIndex("podcasts_id_title_idx").on(podcasts.id, podcasts.title);
