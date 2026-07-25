CREATE TABLE `crawl_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`status` text NOT NULL,
	`cursor` text,
	`request_count` integer DEFAULT 0 NOT NULL,
	`added_count` integer DEFAULT 0 NOT NULL,
	`updated_count` integer DEFAULT 0 NOT NULL,
	`failed_count` integer DEFAULT 0 NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`error_summary` text
);
--> statement-breakpoint
CREATE TABLE `curations` (
	`podcast_id` text PRIMARY KEY NOT NULL,
	`is_published` integer DEFAULT false NOT NULL,
	`issue` text,
	`category` text,
	`design_note` text DEFAULT '' NOT NULL,
	`accent` text DEFAULT '#b74735' NOT NULL,
	`sort_order` integer DEFAULT 9999 NOT NULL,
	`published_at` text
);
--> statement-breakpoint
CREATE TABLE `ingest_nonces` (
	`body_hash` text PRIMARY KEY NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `podcast_images` (
	`podcast_id` text PRIMARY KEY NOT NULL,
	`url` text NOT NULL,
	`source_type` text DEFAULT 'public_page' NOT NULL,
	`width` integer,
	`height` integer,
	`format` text,
	`verified_at` text NOT NULL,
	`is_valid` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `podcasts` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`author` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`category` text,
	`url` text NOT NULL,
	`discovered_at` text NOT NULL,
	`refreshed_at` text NOT NULL,
	`status` text DEFAULT 'candidate' NOT NULL
);
