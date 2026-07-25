import { getChatGPTUser } from "../app/chatgpt-auth";
import { runtimeEnv } from "./db";

export async function requireAdminApi() {
  const user = await getChatGPTUser();
  const expected = runtimeEnv().ADMIN_EMAIL?.trim().toLowerCase();
  if (!user) return { ok: false as const, response: Response.json({ error: "authentication_required" }, { status: 401 }) };
  if (!expected || user.email.trim().toLowerCase() !== expected) return { ok: false as const, response: Response.json({ error: "admin_forbidden" }, { status: 403 }) };
  return { ok: true as const, user };
}

export async function requireAdminPage() {
  const user = await getChatGPTUser();
  const expected = runtimeEnv().ADMIN_EMAIL?.trim().toLowerCase();
  return { user, allowed: Boolean(user && expected && user.email.trim().toLowerCase() === expected), configured: Boolean(expected) };
}
