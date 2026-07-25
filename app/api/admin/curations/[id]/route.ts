import { requireAdminApi } from "../../../../../lib/auth";
import { ensureDatabase } from "../../../../../lib/db";
export async function POST(request: Request,{params}:{params:Promise<{id:string}>}) {
  const auth=await requireAdminApi(); if(!auth.ok) return auth.response;
  const {id}=await params; const body=await request.json() as {isPublished?:boolean;issue?:string;category?:string;designNote?:string;accent?:string;sortOrder?:number};
  if(!/^[a-f0-9]{24}$/.test(id)) return Response.json({error:"invalid_id"},{status:400});
  if(body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent)) return Response.json({error:"invalid_accent"},{status:400});
  const allowedCategories=new Set(["文化","生活","社会","叙事"]);
  if(body.category!==undefined && !allowedCategories.has(body.category)) return Response.json({error:"invalid_category"},{status:400});
  if(body.sortOrder!==undefined && (!Number.isInteger(body.sortOrder) || body.sortOrder<1)) return Response.json({error:"invalid_sort_order"},{status:400});
  const db=await ensureDatabase(); const current=await db.prepare(`SELECT * FROM curations WHERE podcast_id=?`).bind(id).first<Record<string,unknown>>();
  const published=body.isPublished ?? Boolean(current?.is_published); const now=new Date().toISOString();
  await db.prepare(`INSERT INTO curations(podcast_id,is_published,issue,category,design_note,accent,sort_order,published_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(podcast_id) DO UPDATE SET is_published=excluded.is_published,issue=excluded.issue,category=excluded.category,design_note=excluded.design_note,accent=excluded.accent,sort_order=excluded.sort_order,published_at=excluded.published_at`).bind(id,published?1:0,body.issue??current?.issue??null,body.category??current?.category??null,body.designNote??current?.design_note??"",body.accent??current?.accent??"#b74735",body.sortOrder??current?.sort_order??9999,published?(current?.published_at??now):null).run();
  return Response.json({ok:true});
}

export async function DELETE(_request: Request,{params}:{params:Promise<{id:string}>}) {
  const auth=await requireAdminApi();if(!auth.ok)return auth.response;
  const {id}=await params;if(!/^[a-f0-9]{24}$/.test(id))return Response.json({error:"invalid_id"},{status:400});
  const db=await ensureDatabase();
  const podcast=await db.prepare(`SELECT title FROM podcasts WHERE id=?`).bind(id).first<{title:string}>();
  if(!podcast)return Response.json({error:"not_found"},{status:404});
  await db.batch([
    db.prepare(`DELETE FROM curations WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM podcast_images WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM podcasts WHERE id=?`).bind(id),
  ]);
  return Response.json({ok:true,deleted:{id,title:podcast.title}});
}
