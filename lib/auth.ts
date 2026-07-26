import { cookies } from "next/headers";
import { getChatGPTUser } from "../app/chatgpt-auth";
import { runtimeEnv } from "./db";
import { ADMIN_COOKIE, safeEqual, tokenFingerprint } from "./admin-session";

// 管理员身份有两条独立通道：
// 1. ChatGPT 登录 —— 平台注入 oai-authenticated-user-email，与 ADMIN_EMAIL 精确匹配
// 2. 密钥 cookie —— 访问 /admin/login?key=<ADMIN_TOKEN> 后写入，供拿不到上述请求头的浏览器使用
// 任一通道通过即视为管理员。两者都没配置时后台不可用。

export async function hasAdminCookie(): Promise<boolean> {
  const expectedToken = runtimeEnv().ADMIN_TOKEN?.trim();
  if (!expectedToken) return false;
  const jar = await cookies();
  const presented = jar.get(ADMIN_COOKIE)?.value;
  if (!presented) return false;
  return safeEqual(presented, await tokenFingerprint(expectedToken));
}

function expectedEmail(): string | undefined {
  return runtimeEnv().ADMIN_EMAIL?.trim().toLowerCase();
}

function emailMatches(email: string | undefined, expected: string | undefined): boolean {
  return Boolean(expected && email && email.trim().toLowerCase() === expected);
}

export async function requireAdminApi() {
  if (await hasAdminCookie()) return { ok: true as const, user: null };

  const user = await getChatGPTUser();
  const expected = expectedEmail();
  if (!user) return { ok: false as const, response: Response.json({ error: "authentication_required" }, { status: 401 }) };
  if (!emailMatches(user.email, expected)) return { ok: false as const, response: Response.json({ error: "admin_forbidden" }, { status: 403 }) };
  return { ok: true as const, user };
}

export async function requireAdminPage() {
  const viaCookie = await hasAdminCookie();
  const user = await getChatGPTUser();
  const expected = expectedEmail();
  const tokenConfigured = Boolean(runtimeEnv().ADMIN_TOKEN?.trim());
  return {
    user,
    viaCookie,
    allowed: viaCookie || emailMatches(user?.email, expected),
    configured: Boolean(expected) || tokenConfigured,
  };
}
