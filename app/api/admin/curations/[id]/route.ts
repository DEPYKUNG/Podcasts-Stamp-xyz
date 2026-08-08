import { requireAdminApi } from "../../../../../lib/auth";
import { ensureDatabase } from "../../../../../lib/db";
import { isCategory } from "../../../../../lib/types";
export async function POST(request: Request,{params}:{params:Promise<{id:string}>}) {
  const auth=await requireAdminApi(); if(!auth.ok) return auth.response;
  const {id}=await params; const body=await request.json() as {isPublished?:boolean;category?:string;designNote?:string;accent?:string};
  if(!/^[a-f0-9]{24}$/.test(id)) return Response.json({error:"invalid_id"},{status:400});
  if(body.accent && !/^#[0-9a-f]{6}$/i.test(body.accent)) return Response.json({error:"invalid_accent"},{status:400});
  if(body.category!==undefined && !isCategory(body.category)) return Response.json({error:"invalid_category"},{status:400});
  const db=await ensureDatabase(); const current=await db.prepare(`SELECT * FROM curations WHERE podcast_id=?`).bind(id).first<Record<string,unknown>>();
  const published=body.isPublished ?? Boolean(current?.is_published); const now=new Date().toISOString();
  if(body.isPublished===false){const currentRisk=await db.prepare(`SELECT vm.featured_slot,(SELECT COUNT(*) FROM volume_members all_members JOIN curations all_curations ON all_curations.podcast_id=all_members.podcast_id WHERE all_members.volume_id=vm.volume_id AND all_curations.is_published=1) AS member_count FROM volume_members vm JOIN site_settings s ON s.key='current_volume_id' AND s.value=vm.volume_id WHERE vm.podcast_id=?`).bind(id).first<{featured_slot:number|null;member_count:number}>();if(currentRisk&&(currentRisk.featured_slot||Number(currentRisk.member_count)<=4))return Response.json({error:"current_volume_cover"},{status:409});}
  await db.prepare(`INSERT INTO curations(podcast_id,is_published,issue,category,design_note,accent,sort_order,published_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(podcast_id) DO UPDATE SET is_published=excluded.is_published,category=excluded.category,design_note=excluded.design_note,accent=excluded.accent,published_at=excluded.published_at`).bind(id,published?1:0,null,body.category??current?.category??null,body.designNote??current?.design_note??"",body.accent??current?.accent??"#b74735",9999,published?(current?.published_at??now):null).run();
  return Response.json({ok:true});
}

export async function DELETE(_request: Request,{params}:{params:Promise<{id:string}>}) {
  const auth=await requireAdminApi();if(!auth.ok)return auth.response;
  const {id}=await params;if(!/^[a-f0-9]{24}$/.test(id))return Response.json({error:"invalid_id"},{status:400});
  const db=await ensureDatabase();
  const currentRisk=await db.prepare(`SELECT vm.featured_slot,(SELECT COUNT(*) FROM volume_members all_members JOIN curations all_curations ON all_curations.podcast_id=all_members.podcast_id WHERE all_members.volume_id=vm.volume_id AND all_curations.is_published=1) AS member_count FROM volume_members vm JOIN site_settings s ON s.key='current_volume_id' AND s.value=vm.volume_id WHERE vm.podcast_id=?`).bind(id).first<{featured_slot:number|null;member_count:number}>();if(currentRisk&&(currentRisk.featured_slot||Number(currentRisk.member_count)<=4))return Response.json({error:"current_volume_cover"},{status:409});
  const podcast=await db.prepare(`SELECT title FROM podcasts WHERE id=?`).bind(id).first<{title:string}>();
  if(!podcast)return Response.json({error:"not_found"},{status:404});
  await db.batch([
    db.prepare(`DELETE FROM curations WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM volume_members WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM featured_covers WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM podcast_images WHERE podcast_id=?`).bind(id),
    db.prepare(`DELETE FROM podcasts WHERE id=?`).bind(id),
  ]);
  return Response.json({ok:true,deleted:{id,title:podcast.title}});
}
