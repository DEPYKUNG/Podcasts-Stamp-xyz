import { requireAdminApi } from "../../../../lib/auth";
import { XiaoyuzhouClientSource } from "../../../../lib/xiaoyuzhou";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await requireAdminApi(); if (!auth.ok) return auth.response;
  const q = new URL(request.url).searchParams.get("q") ?? "";
  try { return Response.json({ items: await new XiaoyuzhouClientSource().search(q) }); }
  catch (error) { const message=error instanceof Error?error.message:"search_failed"; const blocked=/ACCESS_STOP/.test(message); return Response.json({ error:message, stoppedForAccessLimit:blocked },{status:blocked?503:400}); }
}
