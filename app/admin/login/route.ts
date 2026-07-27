import { handleAdminLogin } from "../../../lib/admin-login";
import { clientFingerprint } from "../../../lib/admin-session";
import { consumeAdminLoginAttempt, database, runtimeEnv } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = runtimeEnv().ADMIN_TOKEN;
  return handleAdminLogin(request, {
    token,
    consumeAttempt: async () => consumeAdminLoginAttempt(database(), await clientFingerprint(request, token ?? "unconfigured")),
  });
}
