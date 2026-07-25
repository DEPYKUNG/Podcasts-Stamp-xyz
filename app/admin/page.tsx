import { redirect } from "next/navigation";
import { chatGPTSignInPath } from "../chatgpt-auth";
import { requireAdminPage } from "../../lib/auth";
import AdminDashboard from "./AdminDashboard";
export const dynamic="force-dynamic";
export default async function AdminPage(){const auth=await requireAdminPage();if(!auth.user)redirect(chatGPTSignInPath("/admin"));if(!auth.configured)return <main className="admin-gate"><h1>后台尚未配置</h1><p>请先在 Sites 中设置 ADMIN_EMAIL。</p></main>;if(!auth.allowed)return <main className="admin-gate"><h1>无权访问</h1><p>当前登录邮箱不在管理员白名单中。</p><a href="/signout-with-chatgpt?return_to=%2F">退出登录</a></main>;return <AdminDashboard/>;}
