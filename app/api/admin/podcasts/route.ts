import { requireAdminApi } from "../../../../lib/auth";
import { ensureDatabase } from "../../../../lib/db";
import { verifyRemoteCoverUrl } from "../../../../lib/cover-url";
import { extractPodcastId } from "../../../../lib/xiaoyuzhou";
export async function POST(request: Request) {
  const auth=await requireAdminApi(); if(!auth.ok) return auth.response;
  const body=await request.json() as {
    action?:"create-manual"; url?:string; imageUrl?:string; title?:string; author?:string; description?:string;
    category?:string; issue?:string; designNote?:string; accent?:string;
    sortOrder?:number; isPublished?:boolean;
  };
  if(body.action!=="create-manual") return Response.json({error:"invalid_action"},{status:400});
  const id=extractPodcastId(body.url ?? "");
  if(!id) return Response.json({error:"invalid_podcast_url"},{status:400});
  const imageUrl=body.imageUrl?.trim() ?? "";
  const imageCheck=await verifyRemoteCoverUrl(imageUrl);
  if(!imageCheck.valid) return Response.json({error:imageCheck.reason},{status:400});
  if(body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent)) return Response.json({error:"invalid_accent"},{status:400});
  const allowedCategories=new Set(["文化","生活","社会","叙事"]);
  if(!body.category || !allowedCategories.has(body.category)) return Response.json({error:"invalid_category"},{status:400});
  const title=body.title?.trim() ?? ""; const author=body.author?.trim() ?? ""; const description=body.description?.trim() ?? "";
  if(!title || title.length>160) return Response.json({error:"invalid_title"},{status:400});
  if(!author || author.length>160) return Response.json({error:"invalid_author"},{status:400});
  if(description.length>4_000) return Response.json({error:"invalid_description"},{status:400});
  const issue=body.issue?.trim() || null; const designNote=body.designNote?.trim() || "";
  if((issue?.length??0)>40 || designNote.length>2_000) return Response.json({error:"invalid_curation_text"},{status:400});
  const sortOrder=body.sortOrder; if(!Number.isInteger(sortOrder) || Number(sortOrder)<1) return Response.json({error:"invalid_sort_order"},{status:400});
  const isPublished=body.isPublished !== false; const url=`https://www.xiaoyuzhoufm.com/podcast/${id}`;
  const db=await ensureDatabase(); const now=new Date().toISOString();
  await db.batch([
    db.prepare(`INSERT INTO podcasts(id,title,author,description,category,url,discovered_at,refreshed_at,status) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,description=excluded.description,category=excluded.category,url=excluded.url,refreshed_at=excluded.refreshed_at,status=excluded.status`).bind(id,title,author,description,body.category,url,now,now,isPublished?"published":"candidate"),
    db.prepare(`INSERT INTO podcast_images(podcast_id,url,source_type,width,height,format,verified_at,is_valid) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(podcast_id) DO UPDATE SET url=excluded.url,source_type=excluded.source_type,width=excluded.width,height=excluded.height,format=excluded.format,verified_at=excluded.verified_at,is_valid=1`).bind(id,imageUrl,"admin_url",null,null,imageCheck.contentType.replace(/^image\//,""),now),
    db.prepare(`INSERT INTO curations(podcast_id,is_published,issue,category,design_note,accent,sort_order,published_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(podcast_id) DO UPDATE SET is_published=excluded.is_published,issue=excluded.issue,category=excluded.category,design_note=excluded.design_note,accent=excluded.accent,sort_order=excluded.sort_order,published_at=excluded.published_at`).bind(id,isPublished?1:0,issue,body.category,designNote,body.accent??"#b74735",sortOrder,isPublished?now:null),
  ]);
  return Response.json({podcast:{id,title,author,description,url,image:{url:imageUrl}},published:isPublished},{status:201});
}
