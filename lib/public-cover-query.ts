import type { Cover } from "./types";

export type PublicCoversResult = { items: Cover[]; featuredItems: Cover[] };
export type PublicCoverQuery = { category?: string | null; q?: string; limit?: number; offset?: number };
export type PublicCoverQueryDependencies = {
  isCategory: (value: unknown) => value is Cover["category"];
  seedYearById: Record<string, number>;
};

type PublicCoverRow = Record<string, unknown>;

function toCover(row: PublicCoverRow, dependencies: PublicCoverQueryDependencies): Cover | null {
  const id = String(row.id ?? "");
  const title = String(row.title ?? "");
  const author = String(row.author ?? "");
  const category = row.category;
  const image = String(row.image ?? "");
  const accent = String(row.accent ?? "");
  const issue = String(row.issue ?? "");
  const url = String(row.url ?? "");
  const note = String(row.note ?? "");
  const publishedAt = String(row.published_at ?? "");
  if (!id || !title || !dependencies.isCategory(category) || !image || !accent || !issue || !url || !publishedAt) return null;
  const publishedYear = new Date(publishedAt).getUTCFullYear();
  if (!Number.isFinite(publishedYear)) return null;
  return { id, title, author, category, image, accent, issue, year: dependencies.seedYearById[id] ?? publishedYear, url, note, published_at: publishedAt };
}

export async function queryPublicCovers(
  db: D1Database,
  query: PublicCoverQuery = {},
  dependencies: PublicCoverQueryDependencies,
): Promise<PublicCoversResult> {
  const conditions: string[] = [];
  const binds: unknown[] = [];
  const category = query.category;
  const q = query.q?.trim().slice(0, 80) ?? "";
  if (category && category !== "全部") { conditions.push("category = ?"); binds.push(category); }
  if (q) { conditions.push("(title LIKE ? OR author LIKE ? OR note LIKE ?)"); const like = `%${q}%`; binds.push(like, like, like); }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const pagination = query.limit === undefined ? "" : "LIMIT ? OFFSET ?";
  const paginationBinds = query.limit === undefined ? [] : [query.limit, query.offset ?? 0];

  const [result, featuredResult] = await Promise.all([
    db.prepare(`WITH published AS (
    SELECT p.id,p.title,p.author,p.url,c.category,c.design_note AS note,c.accent,c.published_at,i.url AS image,
      ROW_NUMBER() OVER (ORDER BY c.published_at ASC, c.sort_order ASC, p.id ASC) AS album_number
    FROM curations c
    JOIN podcasts p ON p.id=c.podcast_id
    JOIN podcast_images i ON i.podcast_id=p.id
    WHERE c.is_published = 1
  )
  SELECT id,title,author,url,category,note,accent,published_at,image,
    printf('NO. %03d', album_number) AS issue
  FROM published ${where}
  ORDER BY album_number
  ${pagination}`).bind(...binds, ...paginationBinds).all<PublicCoverRow>(),

    db.prepare(`WITH published AS (
    SELECT p.id,p.title,p.author,p.url,c.category,c.design_note AS note,c.accent,c.published_at,i.url AS image,
      ROW_NUMBER() OVER (ORDER BY c.published_at ASC, c.sort_order ASC, p.id ASC) AS album_number
    FROM curations c
    JOIN podcasts p ON p.id=c.podcast_id
    JOIN podcast_images i ON i.podcast_id=p.id
    WHERE c.is_published = 1
  )
  SELECT p.id,p.title,p.author,p.url,p.category,p.note,p.accent,p.published_at,p.image,
    printf('NO. %03d',p.album_number) AS issue
  FROM featured_covers f JOIN published p ON p.id=f.podcast_id
  ORDER BY f.slot`).all<PublicCoverRow>(),
  ]);

  const items = (result.results ?? []).map((row) => toCover(row, dependencies)).filter((item): item is Cover => item !== null);
  const featuredCandidates = (featuredResult.results ?? []).map((row) => toCover(row, dependencies)).filter((item): item is Cover => item !== null);
  const featuredItems = featuredCandidates.length === 4 && new Set(featuredCandidates.map((item) => item.id)).size === 4 ? featuredCandidates : [];
  return { items, featuredItems };
}
