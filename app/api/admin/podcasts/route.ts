import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";
import { XiaoyuzhouClientSource } from "../../../../lib/xiaoyuzhou";
export async function POST(request: Request) {
  const auth=await requireAdminApi(); if(!auth.ok) return auth.response;
  const body=await request.json() as { id?:string }; if(!body.id) return Response.json({error:"id_required"},{status:400});
  try {
    const podcast=await new XiaoyuzhouClientSource().getPodcast(body.id); const db=await ensureDatabase(); const now=new Date().toISOString();
    await db.batch([
      db.prepare(`INSERT INTO podcasts(id,title,author,description,url,discovered_at,refreshed_at,status) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,description=excluded.description,url=excluded.url,refreshed_at=excluded.refreshed_at`).bind(podcast.id,podcast.title,podcast.author,podcast.description,podcast.url,now,now,"candidate"),
      db.prepare(`INSERT INTO podcast_images(podcast_id,url,source_type,width,height,format,verified_at,is_valid) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(podcast_id) DO UPDATE SET url=excluded.url,width=excluded.width,height=excluded.height,format=excluded.format,verified_at=excluded.verified_at,is_valid=1`).bind(podcast.id,podcast.image.url,"public_page",podcast.image.width??null,podcast.image.height??null,podcast.image.format??null,now),
    ]);
    return Response.json({ podcast },{status:201});
  } catch(error){return Response.json({error:error instanceof Error?error.message:"add_failed"},{status:400});}
}
