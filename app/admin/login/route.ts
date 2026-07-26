import { buildAdminCookie, isSecureRequest, safeEqual, tokenFingerprint } from "../../../lib/admin-session";
import { runtimeEnv } from "../../../lib/db";

export const dynamic = "force-dynamic";

// GET /admin/login?key=<ADMIN_TOKEN>
// 校验通过后写入 httpOnly cookie 并 302 回 /admin —— 重定向同时也把密钥从
// 地址栏和浏览历史里抹掉，避免留在 URL 上。
export async function GET(request: Request) {
  const token = runtimeEnv().ADMIN_TOKEN?.trim();
  if (!token) {
    return new Response("后台密钥登录尚未启用：请先在 Sites 中设置 ADMIN_TOKEN。", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const key = new URL(request.url).searchParams.get("key")?.trim() ?? "";
  if (!key || !safeEqual(key, token)) {
    return new Response("密钥不正确。", {
      status: 403,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(null, {
    status: 302,
    headers: {
      location: "/admin",
      "set-cookie": buildAdminCookie(await tokenFingerprint(token), isSecureRequest(request)),
      "cache-control": "no-store",
    },
  });
}
