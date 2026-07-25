import { ensureDatabase, runtimeEnv } from "../../../../lib/db";
import { verifyIngestSignature } from "../../../../lib/ingest-auth";
import { validateCoverUrl } from "../../../../lib/images";
import type { PodcastRecord } from "../../../../lib/types";
export async function POST(request:Request){
  const raw=await request.text(); const verified=await verifyIngestSignature(request,raw,runtimeEnv().INGEST_SECRET); if(!verified.ok)return Response.json({error:verified.error},{status:verified.status});
  let body:{podcasts?:PodcastRecord[]}; try{body=JSON.parse(raw);}catch{return Response.json({error:"invalid_json"},{status:400});}
  if(!Array.isArray(body.podcasts)||body.podcasts.length>100)return Response.json({error:"invalid_batch"},{status:400});
  const db=await ensureDatabase(); const replay=await db.prepare(`SELECT 1 FROM ingest_nonces WHERE body_hash=?`).bind(verified.bodyHash).first(); if(replay)return Response.json({error:"replay_rejected"},{status:409});
  let accepted=0; const now=new Date().toISOString();
  for(const p of body.podcasts){if(!/^[a-f0-9]{24}$/.test(p.id)||!p.title||!validateCoverUrl(p.image.url,p.image.width,p.image.height).valid)continue; await db.batch([
    db.prepare(`INSERT INTO podcasts(id,title,author,description,category,url,discovered_at,refreshed_at,status) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,description=excluded.description,category=COALESCE(excluded.category,podcasts.category),url=excluded.url,refreshed_at=excluded.refreshed_at`).bind(p.id,p.title,p.author,p.description,p.category??null,p.url,now,now,"candidate"),
    db.prepare(`INSERT INTO podcast_images(podcast_id,url,source_type,width,height,format,verified_at,is_valid) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(podcast_id) DO UPDATE SET url=excluded.url,width=excluded.width,height=excluded.height,format=excluded.format,verified_at=excluded.verified_at,is_valid=1`).bind(p.id,p.image.url,"public_page",p.image.width??null,p.image.height??null,p.image.format??null,now),
  ]);accepted++;}
  await db.prepare(`INSERT INTO ingest_nonces(body_hash,received_at) VALUES(?,?)`).bind(verified.bodyHash,now).run(); return Response.json({accepted});
}
