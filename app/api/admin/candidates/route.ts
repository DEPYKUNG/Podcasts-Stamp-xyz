import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await requireAdminApi(); if (!auth.ok) return auth.response;
  const db = await ensureDatabase();
  const candidates=await db.prepare(`SELECT p.*,i.url AS image_url,i.width,i.height,i.format,i.is_valid,c.is_published,c.category AS curation_category,c.design_note,c.accent,c.published_at,f.slot AS featured_slot FROM podcasts p LEFT JOIN podcast_images i ON i.podcast_id=p.id LEFT JOIN curations c ON c.podcast_id=p.id LEFT JOIN featured_covers f ON f.podcast_id=p.id ORDER BY p.refreshed_at DESC LIMIT 200`).all();
  return Response.json({ candidates:candidates.results ?? [] });
}
