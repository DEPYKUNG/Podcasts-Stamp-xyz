import { chatGPTSignInPath } from "../chatgpt-auth";
import { requireAdminPage } from "../../lib/auth";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const auth = await requireAdminPage();

  if (auth.allowed) return <AdminDashboard viaCookie={auth.viaCookie} />;

  if (!auth.configured) {
    return (
      <main className="admin-gate">
        <h1>后台尚未配置</h1>
        <p>请先在 Sites 中设置 ADMIN_EMAIL（ChatGPT 登录）或 ADMIN_TOKEN（密钥登录）。</p>
      </main>
    );
  }

  // 这里不再自动跳转 /signin-with-chatgpt：该路由由 Sites 托管层处理，
  // 在拿不到 ChatGPT 会话的浏览器（例如手机 Safari）上会被直接丢回首页，
  // 看起来像「链接失效」。改为显式列出两条可用通道。
  return (
    <main className="admin-gate">
      <h1>{auth.user ? "无权访问" : "需要登录"}</h1>
      {auth.user ? (
        <p>当前 ChatGPT 邮箱不在管理员白名单中。可以换账号登录，或使用管理员密钥。</p>
      ) : (
        <p>在电脑上用 ChatGPT 登录，或在手机上使用管理员密钥。</p>
      )}
      <div className="admin-gate-actions">
        <a href={chatGPTSignInPath("/admin")}>用 ChatGPT 登录</a>
        {auth.user && <a href="/admin/logout">退出当前账号</a>}
      </div>
      <form className="admin-token-form" action="/admin/login" method="post">
        <label htmlFor="admin-key">管理员密钥</label>
        <input id="admin-key" name="key" type="password" autoComplete="current-password" required />
        <button type="submit">用密钥登录</button>
      </form>
      <p className="admin-gate-hint">密钥通过加密连接提交，不会写入网址；登录状态有效期为 30 天。</p>
    </main>
  );
}
