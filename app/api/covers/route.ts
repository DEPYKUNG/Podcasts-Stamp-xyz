import { ensureDatabase } from "../../../lib/db";
import { seedYearById } from "../../../lib/covers";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const db = await ensureDatabase();
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const q = url.searchParams.get("q")?.trim().slice(0,80) ?? "";
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 24, 1), 50);
    const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);
    const conditions: string[] = [];
    const binds: unknown[] = [];
    if (category && category !== "全部") { conditions.push("category = ?"); binds.push(category); }
    if (q) { conditions.push("(title LIKE ? OR author LIKE ? OR note LIKE ?)"); const like=`%${q}%`; binds.push(like,like,like); }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await db.prepare(`WITH published AS (
      SELECT p.id,p.title,p.author,p.url,c.category,c.design_note AS note,c.accent,c.published_at,i.url AS image,
        ROW_NUMBER() OVER (ORDER BY c.published_at ASC, c.sort_order ASC, p.id ASC) AS album_number
      FROM curations c
      JOIN podcasts p ON p.id=c.podcast_id
      JOIN podcast_images i ON i.podcast_id=p.id
      WHERE c.is_published = 1
    )
    SELECT id,title,author,url,category,note,accent,published_at,image,
      printf('NO. %03d', album_number) AS issue
    FROM published ${where}
    ORDER BY album_number
    LIMIT ? OFFSET ?`).bind(...binds,limit,offset).all<Record<string, unknown>>();
    const items = (result.results ?? []).map((row) => ({ ...row, year: seedYearById[String(row.id)] ?? new Date(String(row.published_at ?? new Date().toISOString())).getUTCFullYear() }));
    const featuredResult = await db.prepare(`WITH published AS (
      SELECT p.id,p.title,p.author,p.url,c.category,c.design_note AS note,c.accent,c.published_at,i.url AS image,
        ROW_NUMBER() OVER (ORDER BY c.published_at ASC,c.sort_order ASC,p.id ASC) AS album_number
      FROM curations c
      JOIN podcasts p ON p.id=c.podcast_id
      JOIN podcast_images i ON i.podcast_id=p.id
      WHERE c.is_published=1
    )
    SELECT p.id,p.title,p.author,p.url,p.category,p.note,p.accent,p.published_at,p.image,
      printf('NO. %03d',p.album_number) AS issue
    FROM featured_covers f JOIN published p ON p.id=f.podcast_id
    ORDER BY f.slot`).all<Record<string, unknown>>();
    const featuredItems = (featuredResult.results ?? []).map((row) => ({ ...row, year: seedYearById[String(row.id)] ?? new Date(String(row.published_at ?? new Date().toISOString())).getUTCFullYear() }));
    return Response.json({ items, featuredItems, limit, offset });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "covers_failed" }, { status: 503 }); }
}
