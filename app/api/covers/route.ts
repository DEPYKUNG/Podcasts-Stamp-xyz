import { ensureDatabase } from "../../../lib/db";
import { resolveCoverUrl } from "../../../lib/images";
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
    const conditions = ["c.is_published = 1"];
    const binds: unknown[] = [];
    if (category && category !== "全部") { conditions.push("c.category = ?"); binds.push(category); }
    if (q) { conditions.push("(p.title LIKE ? OR p.author LIKE ? OR c.design_note LIKE ?)"); const like=`%${q}%`; binds.push(like,like,like); }
    const result = await db.prepare(`SELECT p.id,p.title,p.author,p.url,c.category,c.issue,c.design_note AS note,c.accent,c.sort_order,c.published_at,i.url AS image FROM curations c JOIN podcasts p ON p.id=c.podcast_id JOIN podcast_images i ON i.podcast_id=p.id WHERE ${conditions.join(" AND ")} ORDER BY c.sort_order LIMIT ? OFFSET ?`).bind(...binds,limit,offset).all<Record<string, unknown>>();
    const items = await Promise.all((result.results ?? []).map(async (row) => ({ ...row, image: await resolveCoverUrl(String(row.image),String(row.id)), year: seedYearById[String(row.id)] ?? new Date(String(row.published_at ?? new Date().toISOString())).getUTCFullYear() })));
    return Response.json({ items, limit, offset });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "covers_failed" }, { status: 503 }); }
}
