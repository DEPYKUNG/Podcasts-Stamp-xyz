import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { readVolumes } from "../../../lib/volumes";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
const readPageVolumes = cache(() => readVolumes());

export async function generateMetadata({params}:{params:Promise<{number:string}>}):Promise<Metadata>{const number=Number((await params).number);const volume=Number.isInteger(number)?(await readPageVolumes()).find((item)=>item.number===number):null;return volume?{title:`VOL. ${String(number).padStart(2,"0")} ${volume.title}｜小宇宙集邮册`,description:volume.introduction}:{title:"卷册未找到｜小宇宙集邮册"};}

export default async function VolumePage({params}:{params:Promise<{number:string}>}) {
  const number=Number((await params).number); if(!Number.isInteger(number)||number<1)notFound();
  const volumes=await readPageVolumes();const volume=volumes.find((item)=>item.number===number);if(!volume)notFound();
  const ordered=[...volumes].filter((item)=>item.number!==null).sort((a,b)=>Number(a.number)-Number(b.number)); const index=ordered.findIndex((item)=>item.number===number); const previous=ordered[index-1]; const next=ordered[index+1];
  return <main className="volume-page"><header className="volume-page-header"><Link href="/" className="wordmark"><span className="wordmark-mark">集</span><span>小宇宙集邮册</span></Link><Link href="/volumes">所有卷册</Link></header><section className="volume-detail-head"><p className="eyebrow">VOL. {String(number).padStart(2,"0")} · {volume.publishedAt?new Date(volume.publishedAt).getFullYear():""}</p><h1>{volume.title}</h1><p>{volume.introduction}</p><span>{volume.members.length} 枚</span></section><section className="volume-detail-grid">{volume.members.map((cover)=><article key={cover.id}><a href={cover.url} target="_blank" rel="noreferrer" style={{"--accent":cover.accent} as React.CSSProperties}><span className="stamp-perforation"><img src={cover.image} alt={`${cover.title}节目封面`}/></span><span><b>{cover.issue}</b><strong>{cover.title}</strong><small>{cover.author}</small></span></a></article>)}</section><nav className="volume-pager">{previous?<Link href={`/volumes/${previous.number}`}>← VOL. {String(previous.number).padStart(2,"0")} {previous.title}</Link>:<span/>}{next?<Link href={`/volumes/${next.number}`}>VOL. {String(next.number).padStart(2,"0")} {next.title} →</Link>:<span/>}</nav></main>;
}
