import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";
import { extractPodcastId, XiaoyuzhouClientSource } from "../../../../lib/xiaoyuzhou";
export async function POST(request: Request) {
  const auth=await requireAdminApi(); if(!auth.ok) return auth.response;
  const body=await request.json() as {
    action?:"preview"|"create"; id?:string; url?:string; title?:string; author?:string;
    category?:string; issue?:string; designNote?:string; accent?:string;
    sortOrder?:number; isPublished?:boolean;
  };
  const id=body.id ?? extractPodcastId(body.url ?? "");
  if(!id) return Response.json({error:"invalid_podcast_url"},{status:400});
  try {
    const podcast=await new XiaoyuzhouClientSource().getPodcast(id);
    if(body.action==="preview") return Response.json({podcast});
    if(body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent)) return Response.json({error:"invalid_accent"},{status:400});
    const allowedCategories=new Set(["文化","生活","社会","叙事"]);
    if(!body.category || !allowedCategories.has(body.category)) return Response.json({error:"invalid_category"},{status:400});
    const title=body.title?.trim() || podcast.title;
    const author=body.author?.trim() || podcast.author;
    const issue=body.issue?.trim() || null;
    const designNote=body.designNote?.trim() || "";
    const sortOrder=Number.isFinite(body.sortOrder) ? Number(body.sortOrder) : 9999;
    const isPublished=body.isPublished !== false;
    const db=await ensureDatabase(); const now=new Date().toISOString();
    await db.batch([
      db.prepare(`INSERT INTO podcasts(id,title,author,description,category,url,discovered_at,refreshed_at,status) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,description=excluded.description,category=excluded.category,url=excluded.url,refreshed_at=excluded.refreshed_at,status=excluded.status`).bind(podcast.id,title,author,podcast.description,body.category,podcast.url,now,now,isPublished?"published":"candidate"),
      db.prepare(`INSERT INTO podcast_images(podcast_id,url,source_type,width,height,format,verified_at,is_valid) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(podcast_id) DO UPDATE SET url=excluded.url,width=excluded.width,height=excluded.height,format=excluded.format,verified_at=excluded.verified_at,is_valid=1`).bind(podcast.id,podcast.image.url,"public_page",podcast.image.width??null,podcast.image.height??null,podcast.image.format??null,now),
      db.prepare(`INSERT INTO curations(podcast_id,is_published,issue,category,design_note,accent,sort_order,published_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(podcast_id) DO UPDATE SET is_published=excluded.is_published,issue=excluded.issue,category=excluded.category,design_note=excluded.design_note,accent=excluded.accent,sort_order=excluded.sort_order,published_at=excluded.published_at`).bind(podcast.id,isPublished?1:0,issue,body.category,designNote,body.accent??"#b74735",sortOrder,isPublished?now:null),
    ]);
    return Response.json({ podcast:{...podcast,title,author},published:isPublished },{status:201});
  } catch(error){return Response.json({error:error instanceof Error?error.message:"add_failed"},{status:400});}
}
