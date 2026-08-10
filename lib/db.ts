import { env } from "cloudflare:workers";

export type RuntimeEnv = {
  DB?: D1Database;
  ADMIN_EMAIL?: string;
  ADMIN_TOKEN?: string;
};

export function runtimeEnv(): RuntimeEnv { return env as unknown as RuntimeEnv; }
export function database(): D1Database { const db = runtimeEnv().DB; if (!db) throw new Error("D1_UNAVAILABLE"); return db; }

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
