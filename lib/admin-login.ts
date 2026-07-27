import { buildAdminCookie, isSecureRequest, safeEqual, tokenFingerprint } from "./admin-session.ts";

type LoginDependencies = {
  token?: string;
  consumeAttempt: () => Promise<{ allowed: boolean; retryAfter: number }>;
};

const TEXT_HEADERS = { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" };

export async function handleAdminLogin(request: Request, dependencies: LoginDependencies): Promise<Response> {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { ...TEXT_HEADERS, allow: "POST" } });
  }

  let rateLimit: { allowed: boolean; retryAfter: number };
  try {
    rateLimit = await dependencies.consumeAttempt();
  } catch {
    return new Response("管理员登录暂时不可用。", { status: 503, headers: TEXT_HEADERS });
  }
  if (!rateLimit.allowed) {
    return new Response("尝试次数过多，请稍后再试。", {
      status: 429,
      headers: { ...TEXT_HEADERS, "retry-after": String(rateLimit.retryAfter) },
    });
  }

  const token = dependencies.token?.trim();
  let key = "";
  try {
    const form = await request.formData();
    key = String(form.get("key") ?? "").trim();
  } catch {
    return new Response("登录信息无效。", { status: 403, headers: TEXT_HEADERS });
  }
  if (!token || !key || !safeEqual(key, token)) {
    return new Response("登录信息无效。", { status: 403, headers: TEXT_HEADERS });
  }

  return new Response(null, {
    status: 303,
    headers: {
      location: "/admin",
      "set-cookie": buildAdminCookie(await tokenFingerprint(token), isSecureRequest(request)),
      "cache-control": "no-store",
    },
  });
}
