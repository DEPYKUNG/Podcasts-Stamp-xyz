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

export const podcastTitleIndex = uniqueIndex("podcasts_id_title_idx").on(podcasts.id, podcasts.title);
