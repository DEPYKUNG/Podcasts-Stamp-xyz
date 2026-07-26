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
