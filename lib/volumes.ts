import { ensureDatabase } from "./db";
import { isCategory, type Cover, type Volume } from "./types";

type Row = Record<string, unknown>;

function coverFromRow(row: Row): Cover | null {
  const category = row.category;
  if (!isCategory(category)) return null;
  const publishedAt = row.published_at ? String(row.published_at) : "";
  const year = new Date(publishedAt || String(row.discovered_at ?? "")).getUTCFullYear();
  return {
    id: String(row.id), title: String(row.title), author: String(row.author ?? ""), category,
    image: String(row.image), accent: String(row.accent), issue: String(row.issue ?? ""),
    year: Number.isFinite(year) ? year : 0, url: String(row.url),
    note: String(row.note ?? ""), published_at: publishedAt, isPublished: Boolean(row.is_published),
  };
}

export async function readVolumes(options: { includeHidden?: boolean; includeDrafts?: boolean; preserveRepresentativeSlots?: boolean; includeWithdrawnMembers?: boolean } = {}): Promise<Volume[]> {
  const db = await ensureDatabase();
  const conditions = [options.includeDrafts ? "1=1" : "v.status='published'", options.includeHidden ? "1=1" : "v.is_visible=1"];
  const volumes = await db.prepare(`SELECT v.*,s.value AS current_id FROM volumes v LEFT JOIN site_settings s ON s.key='current_volume_id' WHERE ${conditions.join(" AND ")} ORDER BY COALESCE(v.volume_number,999999) DESC,v.created_at DESC`).all<Row>();
  const members = await db.prepare(`WITH published AS (
    SELECT podcast_id,ROW_NUMBER() OVER (ORDER BY published_at ASC,sort_order ASC,podcast_id ASC) AS album_number
    FROM curations WHERE is_published=1
  ) SELECT vm.volume_id,vm.position,vm.featured_slot,p.id,p.title,p.author,p.url,p.discovered_at,
      c.category,c.design_note AS note,c.accent,c.published_at,c.is_published,i.url AS image,
      CASE WHEN published.album_number IS NOT NULL THEN printf('NO. %03d',published.album_number) ELSE '' END AS issue
    FROM volume_members vm JOIN curations c ON c.podcast_id=vm.podcast_id
    JOIN podcasts p ON p.id=vm.podcast_id JOIN podcast_images i ON i.podcast_id=p.id
    LEFT JOIN published ON published.podcast_id=vm.podcast_id
    WHERE ${options.includeWithdrawnMembers ? "1=1" : "c.is_published=1"}
    ORDER BY vm.volume_id,vm.position`).all<Row>();
  const byVolume = new Map<string, Row[]>();
  for (const row of members.results ?? []) byVolume.set(String(row.volume_id), [...(byVolume.get(String(row.volume_id)) ?? []), row]);
  return (volumes.results ?? []).map((row) => {
    const rows = byVolume.get(String(row.id)) ?? [];
    const representativeSlots = Array<string>(4).fill("");
    for (const member of rows) if (Number(member.featured_slot)>0) representativeSlots[Number(member.featured_slot)-1]=String(member.id);
    const selectedRepresentatives = representativeSlots.filter(Boolean);
    const fallbackRepresentatives = row.status === "published" && !options.preserveRepresentativeSlots ? [...selectedRepresentatives, ...rows.map((member)=>String(member.id)).filter((id)=>!selectedRepresentatives.includes(id))].slice(0,4) : selectedRepresentatives;
    return {
      id:String(row.id), number:row.volume_number===null?null:Number(row.volume_number), title:String(row.title), introduction:String(row.introduction??""),
      status:String(row.status) as Volume["status"], isVisible:Boolean(row.is_visible), isCurrent:String(row.current_id??"")===String(row.id),
      publishedAt:row.published_at?String(row.published_at):null,
      members:rows.map(coverFromRow).filter((cover):cover is Cover=>cover!==null),
      representativeIds:options.preserveRepresentativeSlots?representativeSlots:fallbackRepresentatives,
    };
  });
}

export async function readCurrentVolume(): Promise<Volume | null> {
  return (await readVolumes()).find((volume) => volume.isCurrent) ?? null;
}

export async function readVolumeByNumber(number: number): Promise<Volume | null> {
  return (await readVolumes()).find((volume) => volume.number === number) ?? null;
}

export function attachVolumeReferences(covers: Cover[], volumes: Volume[]): Cover[] {
  const references = new Map<string, Array<{ number: number; title: string }>>();
  for (const volume of volumes) {
    if (volume.number === null) continue;
    for (const member of volume.members) references.set(member.id, [...(references.get(member.id) ?? []), { number: volume.number, title: volume.title }]);
  }
  return covers.map((cover) => ({ ...cover, volumes: references.get(cover.id) ?? [] }));
}
