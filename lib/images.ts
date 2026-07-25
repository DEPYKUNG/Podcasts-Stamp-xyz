import { runtimeEnv } from "./db";
import { validateCoverUrl } from "./cover-url";
export { validateCoverUrl } from "./cover-url";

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
