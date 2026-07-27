CREATE TABLE IF NOT EXISTS admin_login_attempts (
  scope TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(scope, window_start)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS admin_login_attempts_window_idx ON admin_login_attempts(window_start);
