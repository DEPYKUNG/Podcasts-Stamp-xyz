import type { PodcastRecord } from "./types";
import { validateCoverUrl } from "./images";

export type DiscoveryPage = { podcasts: PodcastRecord[]; cursor: string | null; done: boolean };
export interface PodcastDiscoverySource {
  discover(cursor?: string | null): Promise<DiscoveryPage>;
  search(keyword: string): Promise<PodcastRecord[]>;
  getPodcast(id: string): Promise<PodcastRecord>;
}

export function extractPodcastId(value: string) {
  const input = value.trim();
  if (/^[a-f0-9]{24}$/.test(input)) return input;
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.hostname !== "www.xiaoyuzhoufm.com") return null;
    const match = url.pathname.match(/^\/podcast\/([a-f0-9]{24})\/?$/);
    return match?.[1] ?? null;
  } catch { return null; }
}

type PagePodcast = { pid?: string; title?: string; author?: string; brief?: string; description?: string; image?: { picUrl?: string; width?: number; height?: number; format?: string } };

function metaContent(html: string, key: string) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const tag = tags.find((value) => new RegExp(`(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}["']`, "i").test(value));
  return tag?.match(/content=["']([^"']*)["']/i)?.[1];
}

function podcastFromPublicMetadata(html: string, expectedId?: string): PagePodcast | undefined {
  if (!expectedId) return undefined;
  const title = metaContent(html, "og:title");
  const image = metaContent(html, "og:image");
  if (!title || !image) return undefined;
  const schemaMatch = html.match(/<script[^>]+(?:name=["']schema:podcast-show["']|type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/i);
  let schema: { author?: string; description?: string } = {};
  try { schema = schemaMatch ? JSON.parse(schemaMatch[1]) : {}; } catch { /* Open Graph remains a valid fallback. */ }
  return { pid: expectedId, title, author: schema.author ?? "", description: metaContent(html, "og:description") ?? schema.description ?? "", image: { picUrl: image } };
}

export function parsePodcastPage(html: string, expectedId?: string): PodcastRecord {
  const match = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  let podcast: PagePodcast | undefined;
  if (match) {
    const data = JSON.parse(match[1]) as { props?: { pageProps?: { podcast?: PagePodcast } } };
    podcast = data.props?.pageProps?.podcast;
  }
  podcast ??= podcastFromPublicMetadata(html, expectedId);
  if (!match && !podcast) throw new Error("XIAOYUZHOU_STRUCTURED_DATA_MISSING");
  if (!podcast?.pid || !podcast.title || !podcast.image?.picUrl) throw new Error("XIAOYUZHOU_PODCAST_INVALID");
  if (expectedId && podcast.pid !== expectedId) throw new Error("XIAOYUZHOU_ID_MISMATCH");
  const imageCheck = validateCoverUrl(podcast.image.picUrl, podcast.image.width, podcast.image.height);
  if (!imageCheck.valid) throw new Error(`XIAOYUZHOU_IMAGE_${imageCheck.reason.toUpperCase()}`);
  return {
    id: podcast.pid,
    title: podcast.title,
    author: podcast.author ?? "",
    description: podcast.description ?? podcast.brief ?? "",
    url: `https://www.xiaoyuzhoufm.com/podcast/${podcast.pid}`,
    image: { url: podcast.image.picUrl, width: podcast.image.width, height: podcast.image.height, format: podcast.image.format },
  };
}

export class XiaoyuzhouClientSource implements PodcastDiscoverySource {
  private readonly publicBase = "https://www.xiaoyuzhoufm.com";
  private readonly apiBase = "https://api.xiaoyuzhoufm.com";
  private async request(path: string, init?: RequestInit) {
    const response = await fetch(path.startsWith("http") ? path : `${this.apiBase}${path}`, { ...init, headers: { accept: "application/json,text/html", "user-agent": "Podcasts-Stamp/1.0 (+non-commercial cover index)", ...init?.headers }, signal: AbortSignal.timeout(12000) });
    if (response.status === 401 || response.status === 403 || response.status === 429) throw new Error(`XIAOYUZHOU_ACCESS_STOP_${response.status}`);
    if (!response.ok) throw new Error(`XIAOYUZHOU_HTTP_${response.status}`);
    return response;
  }
  async getPodcast(id: string) {
    if (!/^[a-f0-9]{24}$/.test(id)) throw new Error("INVALID_PODCAST_ID");
    const response = await this.request(`${this.publicBase}/podcast/${id}`);
    return parsePodcastPage(await response.text(), id);
  }
  async search(keyword: string) {
    const value = keyword.trim();
    if (value.length < 2 || value.length > 80) throw new Error("INVALID_SEARCH_QUERY");
    const response = await this.request("/v1/search/create", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ keyword: value, type: "PODCAST", limit: 10 }) });
    const data = await response.json() as { data?: Array<{ pid?: string }> };
    const ids = [...new Set((data.data ?? []).map((item) => item.pid).filter((id): id is string => Boolean(id)))].slice(0, 10);
    const results: PodcastRecord[] = [];
    for (const id of ids) { results.push(await this.getPodcast(id)); await randomDelay(350, 700); }
    return results;
  }
  async discover(cursor?: string | null) {
    const response = await this.request("/v1/discovery-feed/list", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cursor: cursor ?? null, limit: 20 }) });
    const data = await response.json() as { data?: Array<{ pid?: string }>; cursor?: string | null; loadMoreKey?: string | null };
    const ids = [...new Set((data.data ?? []).map((item) => item.pid).filter((id): id is string => Boolean(id)))].slice(0, 20);
    const podcasts: PodcastRecord[] = [];
    for (const id of ids) { podcasts.push(await this.getPodcast(id)); await randomDelay(450, 950); }
    const next = data.cursor ?? data.loadMoreKey ?? null;
    return { podcasts, cursor: next, done: !next };
  }
}

export function randomDelay(min: number, max: number) { return new Promise((resolve) => setTimeout(resolve, min + Math.floor(Math.random() * (max - min + 1)))); }
