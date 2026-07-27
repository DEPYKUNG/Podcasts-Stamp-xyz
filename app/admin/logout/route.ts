import { clearAdminCookie, isSecureRequest } from "../../../lib/admin-session";
import { getChatGPTUser } from "../../chatgpt-auth";

export const dynamic = "force-dynamic";

// GET /admin/logout
// 清掉密钥 cookie。若同时存在 ChatGPT 会话，再交给平台的登出流程；
// 否则直接回首页（密钥登录的用户并没有 ChatGPT 会话可登出）。
export async function GET(request: Request) {
  const user = await getChatGPTUser();
  return new Response(null, {
    status: 302,
    headers: {
      location: user ? "/signout-with-chatgpt?return_to=%2F" : "/",
      "set-cookie": clearAdminCookie(isSecureRequest(request)),
      "cache-control": "no-store",
    },
  });
}
