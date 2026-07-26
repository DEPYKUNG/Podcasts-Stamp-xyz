import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("Xiaoyuzhou integration only extracts a podcast ID locally",async()=>{const source=await readFile(new URL("../lib/xiaoyuzhou.ts",import.meta.url),"utf8");assert.match(source,/extractPodcastId/);assert.doesNotMatch(source,/fetch\s*\(/);assert.doesNotMatch(source,/api\.xiaoyuzhoufm\.com|discovery-feed|search\/create/);});
test("seed keeps twelve stable curated entries",async()=>{const source=await readFile(new URL("../lib/covers.ts",import.meta.url),"utf8");assert.equal((source.match(/"NO\. \d{3}"/g)??[]).length,12);assert.match(source,/"NO\. 001"/);assert.match(source,/"NO\. 012"/);});
test("database migration removes obsolete ingestion tables",async()=>{const migration=await readFile(new URL("../drizzle/0001_fancy_mother_askani.sql",import.meta.url),"utf8");assert.match(migration,/DROP TABLE `crawl_runs`/);assert.match(migration,/DROP TABLE `ingest_nonces`/);});
test("admin creates a curated podcast from manually entered fields",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");assert.match(dashboard,/新建精选播客封面/);assert.match(dashboard,/节目简介/);assert.match(dashboard,/创建后立即发布/);assert.match(route,/action!=="create-manual"/);assert.doesNotMatch(route,/XiaoyuzhouClientSource/);assert.match(route,/"admin_url"/);assert.match(route,/INSERT INTO curations/);assert.match(route,/isPublished/);});
test("manual admin creation stores canonical podcast and cover URLs",async()=>{const route=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");assert.match(route,/const url=`https:\/\/www\.xiaoyuzhoufm\.com\/podcast\/\$\{id\}`/);assert.match(route,/\.bind\(id,title,author,description,body\.category,url/);assert.match(route,/\.bind\(id,imageUrl,"admin_url"/);assert.match(route,/isPublished\?1:0/);});
test("manual cover validation allows exact Xiaoyuzhou image hosts",async()=>{const source=await readFile(new URL("../lib/cover-url.ts",import.meta.url),"utf8");assert.match(source,/"image\.xyzcdn\.net"/);assert.match(source,/"static\.xiaoyuzhoufm\.com"/);assert.match(source,/"bts-image\.xyzcdn\.net"/);assert.match(source,/url\.protocol !== "https:"/);assert.match(source,/contentType\?\.startsWith\("image\/"\)/);assert.match(source,/MAX_IMAGE_URL_LENGTH/);});
test("admin saves curation edits without changing publish state",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");assert.match(dashboard,/published===undefined\?\{\}:\{isPublished:published\}/);assert.match(dashboard,/type="submit" disabled=\{saving\}>保存/);assert.match(dashboard,/publish-action|withdraw-action/);assert.match(route,/invalid_category/);assert.match(route,/invalid_sort_order/);});
test("admin supports delete and three collection views",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");assert.match(dashboard,/List/);assert.match(dashboard,/Grid/);assert.match(dashboard,/Gallery/);assert.match(dashboard,/已发布/);assert.match(dashboard,/已撤下/);assert.match(dashboard,/永久删除/);assert.match(dashboard,/method:"DELETE"/);assert.match(route,/export async function DELETE/);assert.match(route,/DELETE FROM curations/);assert.match(route,/DELETE FROM podcast_images/);assert.match(route,/DELETE FROM podcasts/);});
test("public copy accurately describes manual entry without fetching",async()=>{const page=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");const readme=await readFile(new URL("../README.md",import.meta.url),"utf8");assert.match(page,/本站不会抓取小宇宙节目页面/);assert.match(readme,/不请求小宇宙节目页、搜索接口或发现接口/);assert.doesNotMatch(readme,/每周尝试更新|Scheduled ingestion|INGEST_SECRET/);});
test("categories describe design language and come from one shared source",async()=>{const types=await readFile(new URL("../lib/types.ts",import.meta.url),"utf8");const covers=await readFile(new URL("../lib/covers.ts",import.meta.url),"utf8");const page=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const createRoute=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");const editRoute=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");
  assert.match(types,/export const CATEGORIES = \["字体为主", "图形符号", "插画手绘", "影像人像"\] as const/);
  for(const source of [covers,page,dashboard,createRoute,editRoute]) assert.doesNotMatch(source,/"文化"|"生活"|"社会"|"叙事"/);
  for(const route of [createRoute,editRoute]) assert.match(route,/isCategory\(body\.category\)/);
  assert.match(dashboard,/CATEGORIES\.map/);
  assert.match(page,/const filters: Filter\[\] = \["全部", \.\.\.CATEGORIES\]/);
  assert.equal((covers.match(/"字体为主"/g)??[]).length,5);
  assert.equal((covers.match(/"图形符号"/g)??[]).length,3);
  assert.equal((covers.match(/"插画手绘"/g)??[]).length,3);
  assert.equal((covers.match(/"影像人像"/g)??[]).length,1);});
test("site is named consistently as 小宇宙集邮册",async()=>{const page=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");const layout=await readFile(new URL("../app/layout.tsx",import.meta.url),"utf8");
  assert.match(layout,/title: "小宇宙集邮册｜/);
  assert.match(page,/<span>小宇宙集邮册<\/span>/);
  assert.match(page,/<b>小宇宙集邮册<\/b>/);
  for(const source of [page,layout]) assert.doesNotMatch(source,/节目封面邮局|封面邮册|我的邮册|我的贴册|我的收藏|我的册子/);});
test("legacy category values are migrated for existing D1 rows",async()=>{const db=await readFile(new URL("../lib/db.ts",import.meta.url),"utf8");const migration=await readFile(new URL("../drizzle/0002_stamp_design_categories.sql",import.meta.url),"utf8");
  assert.match(db,/export async function migrateLegacyCategories/);
  assert.match(db,/await migrateLegacyCategories\(db\)/);
  assert.match(migration,/UPDATE curations SET category = '影像人像'/);
  assert.match(migration,/WHERE category IN \('文化','生活','社会','叙事'\)/);});
test("admin token login is a second channel with hardened cookie flags",async()=>{const session=await readFile(new URL("../lib/admin-session.ts",import.meta.url),"utf8");const auth=await readFile(new URL("../lib/auth.ts",import.meta.url),"utf8");const login=await readFile(new URL("../app/admin/login/route.ts",import.meta.url),"utf8");const logout=await readFile(new URL("../app/admin/logout/route.ts",import.meta.url),"utf8");const page=await readFile(new URL("../app/admin/page.tsx",import.meta.url),"utf8");
  // cookie 存指纹而非明文密钥，且带齐 HttpOnly / SameSite / Max-Age
  assert.match(session,/crypto\.subtle\.digest\("SHA-256"/);
  for(const flag of [/"HttpOnly"/,/"SameSite=Lax"/,/Max-Age=\$\{ADMIN_COOKIE_MAX_AGE\}/,/"Secure"/]) assert.match(session,flag);
  // 密钥比较必须定长，不能用 === 提前返回
  assert.match(session,/export function safeEqual/);
  assert.match(session,/diff \|= a\.charCodeAt\(index\) \^ b\.charCodeAt\(index\)/);
  assert.match(login,/safeEqual\(key, token\)/);
  assert.doesNotMatch(login,/key\s*===\s*token/);
  // 未配置 ADMIN_TOKEN 时密钥通道必须关闭，不能放行
  assert.match(auth,/if \(!expectedToken\) return false/);
  assert.match(login,/if \(!token\)/);
  // 登录成功后 302 回 /admin，把密钥从地址栏抹掉
  assert.match(login,/status: 302/);
  assert.match(login,/location: "\/admin"/);
  // 两条通道并行：cookie 或 ChatGPT 邮箱任一通过
  assert.match(auth,/if \(await hasAdminCookie\(\)\) return \{ ok: true as const/);
  assert.match(auth,/allowed: viaCookie \|\| emailMatches/);
  // 登出会清 cookie
  assert.match(logout,/clearAdminCookie/);
  assert.match(page,/href="\/admin\/logout"/);
  // 不再无条件跳转 ChatGPT 登录（手机上会被丢回首页）
  assert.doesNotMatch(page,/redirect\(chatGPTSignInPath/);});

