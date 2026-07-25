import { runtimeEnv } from "./db";

const ALLOWED_IMAGE_HOSTS = new Set(["image.xyzcdn.net", "static.xiaoyuzhoufm.com"]);

export function validateCoverUrl(value: string, width?: number | null, height?: number | null) {
  let url: URL;
  try { url = new URL(value); } catch { return { valid: false, reason: "invalid_url" } as const; }
  if (url.protocol !== "https:") return { valid: false, reason: "https_required" } as const;
  if (!ALLOWED_IMAGE_HOSTS.has(url.hostname)) return { valid: false, reason: "host_not_allowed" } as const;
  if (width && height && Math.abs(width / height - 1) > 0.08) return { valid: false, reason: "unexpected_ratio" } as const;
  return { valid: true } as const;
}

export async function resolveCoverUrl(currentUrl: string, podcastId: string) {
  const config = runtimeEnv();
  if (!config.XIAOYUZHOU_BACKEND_API_URL || !config.XIAOYUZHOU_BACKEND_API_TOKEN) return currentUrl;
  try {
    const response = await fetch(`${config.XIAOYUZHOU_BACKEND_API_URL.replace(/\/$/, "")}/podcasts/${encodeURIComponent(podcastId)}/cover`, {
      headers: { authorization: `Bearer ${config.XIAOYUZHOU_BACKEND_API_TOKEN}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return currentUrl;
    const data = await response.json() as { url?: string };
    return data.url && validateCoverUrl(data.url).valid ? data.url : currentUrl;
  } catch { return currentUrl; }
}
