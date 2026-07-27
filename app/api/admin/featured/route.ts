import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";

export async function PUT(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;
  const body = await request.json() as { ids?: unknown };
  if (!Array.isArray(body.ids) || body.ids.length !== 4) return Response.json({ error: "four_required" }, { status: 400 });
  const ids = body.ids.map(String);
  if (new Set(ids).size !== 4 || ids.some((id) => !/^[a-f0-9]{24}$/.test(id))) return Response.json({ error: "invalid_ids" }, { status: 400 });

  const db = await ensureDatabase();
  const placeholders = ids.map(() => "?").join(",");
  const published = await db.prepare(`SELECT podcast_id FROM curations WHERE is_published=1 AND podcast_id IN (${placeholders})`).bind(...ids).all<{ podcast_id: string }>();
  if ((published.results?.length ?? 0) !== 4) return Response.json({ error: "published_only" }, { status: 400 });
  await db.batch([
    db.prepare(`DELETE FROM featured_covers`),
    ...ids.map((id, index) => db.prepare(`INSERT INTO featured_covers(slot,podcast_id) VALUES(?,?)`).bind(index + 1, id)),
  ]);
  return Response.json({ ok: true, ids });
}
