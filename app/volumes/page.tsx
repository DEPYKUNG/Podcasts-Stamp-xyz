import Link from "next/link";
import { readVolumes } from "../../lib/volumes";

export const dynamic = "force-dynamic";

export default async function VolumesPage() {
  const volumes = await readVolumes();
  return <main className="volume-page"><header className="volume-page-header"><Link href="/" className="wordmark"><span className="wordmark-mark">集</span><span>播客集邮册</span></Link><Link href="/">返回首页</Link></header><section className="volume-index-intro"><p className="eyebrow">VOLUME INDEX</p><h1>卷册</h1><p>每一卷围绕一种观看方式重新编排馆藏，让熟悉的封面在不同主题里再次相遇。</p></section><section className="volume-index-list">{volumes.map((volume)=><Link href={`/volumes/${volume.number}`} className="volume-index-row" key={volume.id}><div><span>VOL. {String(volume.number).padStart(2,"0")}</span><h2>{volume.title}</h2><p>{volume.introduction}</p></div><div className="volume-index-covers">{volume.members.slice(0,4).map((cover)=><img key={cover.id} src={cover.image} alt=""/>)}</div><b>{volume.members.length} 枚 →</b></Link>)}</section></main>;
}
