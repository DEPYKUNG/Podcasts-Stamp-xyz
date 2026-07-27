// 管理员密钥登录：与 ChatGPT 登录并行的第二条通道，用于手机等拿不到
// oai-authenticated-user-email 请求头的浏览器。
//
// cookie 里存的是 ADMIN_TOKEN 的 SHA-256 指纹而非明文，这样即使 cookie 被读出，
// 环境变量里的原始密钥也不会直接泄露。指纹本身仍是访问凭据，按密码对待。

export const ADMIN_COOKIE = "stamp_admin";
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export async function tokenFingerprint(token: string): Promise<string> {
  const data = new TextEncoder().encode(`stamp-admin:v1:${token}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// 定长比较，避免用 === 时的提前返回泄露匹配前缀长度。
export function safeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let index = 0; index < length; index += 1) {
    diff |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
  }
  return diff === 0;
}

export function buildAdminCookie(fingerprint: string, secure: boolean): string {
  const parts = [
    `${ADMIN_COOKIE}=${fingerprint}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${ADMIN_COOKIE_MAX_AGE}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearAdminCookie(secure: boolean): string {
  const parts = [`${ADMIN_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function isSecureRequest(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}

export async function clientFingerprint(request: Request, secret: string): Promise<string> {
  const address = request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  return tokenFingerprint(`client:${secret}:${address}`);
}
