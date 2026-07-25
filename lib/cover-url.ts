const ALLOWED_IMAGE_HOSTS = new Set(["image.xyzcdn.net", "static.xiaoyuzhoufm.com", "bts-image.xyzcdn.net"]);
const MAX_IMAGE_URL_LENGTH = 2_048;

export function validateCoverUrl(value: string, width?: number | null, height?: number | null) {
  if (!value || value.length > MAX_IMAGE_URL_LENGTH) return { valid: false, reason: "invalid_url" } as const;
  let url: URL;
  try { url = new URL(value); } catch { return { valid: false, reason: "invalid_url" } as const; }
  if (url.protocol !== "https:") return { valid: false, reason: "https_required" } as const;
  if (url.username || url.password || url.port) return { valid: false, reason: "invalid_url" } as const;
  if (!ALLOWED_IMAGE_HOSTS.has(url.hostname)) return { valid: false, reason: "host_not_allowed" } as const;
  if (width && height && Math.abs(width / height - 1) > 0.08) return { valid: false, reason: "unexpected_ratio" } as const;
  return { valid: true } as const;
}

export async function verifyRemoteCoverUrl(value: string, fetcher: typeof fetch = fetch) {
  const validation = validateCoverUrl(value);
  if (!validation.valid) return validation;
  try {
    let response = await fetcher(value, { method: "HEAD", headers: { accept: "image/*" }, redirect: "follow", signal: AbortSignal.timeout(8_000) });
    if (response.status === 405 || response.status === 501) response = await fetcher(value, { headers: { accept: "image/*", range: "bytes=0-0" }, redirect: "follow", signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return { valid: false, reason: "image_unreachable" } as const;
    const finalUrl = validateCoverUrl(response.url || value);
    if (!finalUrl.valid) return { valid: false, reason: "redirect_not_allowed" } as const;
    const contentType = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
    if (!contentType?.startsWith("image/")) return { valid: false, reason: "not_an_image" } as const;
    return { valid: true, contentType } as const;
  } catch { return { valid: false, reason: "image_unreachable" } as const; }
}
