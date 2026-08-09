import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("Xiaoyuzhou integration only extracts a podcast ID locally",async()=>{const source=await readFile(new URL("../lib/xiaoyuzhou.ts",import.meta.url),"utf8");assert.match(source,/extractPodcastId/);assert.doesNotMatch(source,/fetch\s*\(/);assert.doesNotMatch(source,/api\.xiaoyuzhoufm\.com|discovery-feed|search\/create/);});
test("seed keeps twelve stable curated entries",async()=>{const source=await readFile(new URL("../lib/covers.ts",import.meta.url),"utf8");assert.equal((source.match(/"NO\. \d{3}"/g)??[]).length,12);assert.match(source,/"NO\. 001"/);assert.match(source,/"NO\. 012"/);});
test("database migration removes obsolete ingestion tables",async()=>{const migration=await readFile(new URL("../drizzle/0001_fancy_mother_askani.sql",import.meta.url),"utf8");assert.match(migration,/DROP TABLE `crawl_runs`/);assert.match(migration,/DROP TABLE `ingest_nonces`/);});
test("admin creates a curated podcast from manually entered fields",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");assert.match(dashboard,/新建精选播客封面/);assert.match(dashboard,/节目简介/);assert.match(dashboard,/创建后立即发布/);assert.match(route,/action!=="create-manual"/);assert.doesNotMatch(route,/XiaoyuzhouClientSource/);assert.match(route,/"admin_url"/);assert.match(route,/INSERT INTO curations/);assert.match(route,/isPublished/);});
test("manual admin creation stores canonical podcast and cover URLs",async()=>{const route=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");assert.match(route,/const url=`https:\/\/www\.xiaoyuzhoufm\.com\/podcast\/\$\{id\}`/);assert.match(route,/\.bind\(id,title,author,description,body\.category,url/);assert.match(route,/\.bind\(id,imageUrl,"admin_url"/);assert.match(route,/isPublished\?1:0/);});
test("manual cover validation allows exact Xiaoyuzhou image hosts",async()=>{const source=await readFile(new URL("../lib/cover-url.ts",import.meta.url),"utf8");assert.match(source,/"image\.xyzcdn\.net"/);assert.match(source,/"static\.xiaoyuzhoufm\.com"/);assert.match(source,/"bts-image\.xyzcdn\.net"/);assert.match(source,/url\.protocol !== "https:"/);assert.match(source,/contentType\?\.startsWith\("image\/"\)/);assert.match(source,/MAX_IMAGE_URL_LENGTH/);});
test("admin saves curation edits without changing publish state",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");assert.match(dashboard,/published===undefined\?\{\}:\{isPublished:published\}/);assert.match(dashboard,/type="submit" disabled=\{saving\}>保存/);assert.match(dashboard,/publish-action|withdraw-action/);assert.match(route,/invalid_category/);});
test("public issue numbers are derived from the complete published album",async()=>{const publicQuery=await readFile(new URL("../lib/public-cover-query.ts",import.meta.url),"utf8");const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");assert.match(publicQuery,/ROW_NUMBER\(\) OVER \(ORDER BY c\.published_at ASC, c\.sort_order ASC, p\.id ASC\)/);assert.match(publicQuery,/printf\('NO\. %03d', album_number\) AS issue/);assert.match(publicQuery,/FROM published \$\{where\}/);assert.doesNotMatch(dashboard,/name="issue"|name="sortOrder"|展示编号|<span>排序<\/span>/);});
test("withdrawal clears publication time and republishing gets a new time",async()=>{const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");assert.match(route,/published\?\(current\?\.published_at\?\?now\):null/);assert.match(route,/published_at=excluded\.published_at/);});
test("admin supports delete and three collection views",async()=>{const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");assert.match(dashboard,/List/);assert.match(dashboard,/Grid/);assert.match(dashboard,/Gallery/);assert.match(dashboard,/已发布/);assert.match(dashboard,/已撤下/);assert.match(dashboard,/永久删除/);assert.match(dashboard,/method:"DELETE"/);assert.match(route,/export async function DELETE/);assert.match(route,/DELETE FROM curations/);assert.match(route,/DELETE FROM podcast_images/);assert.match(route,/DELETE FROM podcasts/);});
test("public copy accurately describes manual entry without fetching",async()=>{const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");const readme=await readFile(new URL("../README.md",import.meta.url),"utf8");assert.match(page,/本站不会抓取小宇宙节目页面/);assert.match(readme,/不请求小宇宙节目页、搜索接口或发现接口/);assert.doesNotMatch(readme,/每周尝试更新|Scheduled ingestion|INGEST_SECRET/);});
test("categories describe design language and come from one shared source",async()=>{const types=await readFile(new URL("../lib/types.ts",import.meta.url),"utf8");const covers=await readFile(new URL("../lib/covers.ts",import.meta.url),"utf8");const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");const dashboard=await readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8");const createRoute=await readFile(new URL("../app/api/admin/podcasts/route.ts",import.meta.url),"utf8");const editRoute=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");
  assert.match(types,/export const CATEGORIES = \["字体为主", "图形符号", "插画手绘", "影像人像"\] as const/);
  for(const source of [covers,page,dashboard,createRoute,editRoute]) assert.doesNotMatch(source,/"文化"|"生活"|"社会"|"叙事"/);
  for(const route of [createRoute,editRoute]) assert.match(route,/isCategory\(body\.category\)/);
  assert.match(dashboard,/CATEGORIES\.map/);
  assert.match(page,/const filters: Filter\[\] = \["全部", \.\.\.CATEGORIES\]/);
  assert.equal((covers.match(/"字体为主"/g)??[]).length,5);
  assert.equal((covers.match(/"图形符号"/g)??[]).length,3);
  assert.equal((covers.match(/"插画手绘"/g)??[]).length,3);
  assert.equal((covers.match(/"影像人像"/g)??[]).length,1);});
test("site is named consistently as 播客集邮册",async()=>{const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");const layout=await readFile(new URL("../app/layout.tsx",import.meta.url),"utf8");
  assert.match(layout,/title: "播客集邮册｜/);
  assert.match(page,/<span>播客集邮册<\/span>/);
  assert.match(page,/<b>播客集邮册<\/b>/);
  assert.doesNotMatch(page,/XYZ STAMP ALBUM|小宇宙集邮册/);
  for(const source of [page,layout]) assert.doesNotMatch(source,/节目封面邮局|封面邮册|我的邮册|我的贴册|我的收藏|我的册子/);});
test("the default first-volume copy migrates without overwriting edited introductions",async()=>{const migration=await readFile(new URL("../drizzle/0006_podcast_stamp_album_copy.sql",import.meta.url),"utf8");
  assert.match(migration,/SET introduction = '收录中文播客里那些让人眼前一亮、值得多看几眼的封面。'/);
  assert.match(migration,/WHERE introduction = '收录小宇宙上那些让人眼前一亮，想要多看几眼的播客封面。'/);});
test("legacy category values are migrated by versioned deployment SQL",async()=>{const db=await readFile(new URL("../lib/db.ts",import.meta.url),"utf8");const migration=await readFile(new URL("../drizzle/0002_stamp_design_categories.sql",import.meta.url),"utf8");
  assert.doesNotMatch(db,/migrateLegacyCategories|CREATE TABLE|seedCovers/);
  assert.match(migration,/UPDATE curations SET category = '影像人像'/);
  assert.match(migration,/WHERE category IN \('文化','生活','社会','叙事'\)/);});
test("admin token login is a second channel with hardened cookie flags",async()=>{const session=await readFile(new URL("../lib/admin-session.ts",import.meta.url),"utf8");const auth=await readFile(new URL("../lib/auth.ts",import.meta.url),"utf8");const login=await readFile(new URL("../app/admin/login/route.ts",import.meta.url),"utf8");const logout=await readFile(new URL("../app/admin/logout/route.ts",import.meta.url),"utf8");const page=await readFile(new URL("../app/admin/page.tsx",import.meta.url),"utf8");
  // cookie 存指纹而非明文密钥，且带齐 HttpOnly / SameSite / Max-Age
  assert.match(session,/crypto\.subtle\.digest\("SHA-256"/);
  for(const flag of [/"HttpOnly"/,/"SameSite=Strict"/,/Max-Age=\$\{ADMIN_COOKIE_MAX_AGE\}/,/"Secure"/]) assert.match(session,flag);
  // 密钥比较必须定长，不能用 === 提前返回
  assert.match(session,/export function safeEqual/);
  assert.match(session,/diff \|=/);
  // 未配置 ADMIN_TOKEN 时密钥通道必须关闭，不能放行
  assert.match(auth,/if \(!expectedToken\) return false/);
  assert.match(login,/export async function POST/);
  assert.doesNotMatch(login,/export async function GET|searchParams/);
  // 两条通道并行：cookie 或 ChatGPT 邮箱任一通过
  assert.match(auth,/if \(await hasAdminCookie\(\)\) return \{ ok: true as const/);
  assert.match(auth,/allowed: viaCookie \|\| emailMatches/);
  // 登出会清 cookie
  assert.match(logout,/clearAdminCookie/);
  assert.match(page,/href="\/admin\/logout"/);
  // 不再无条件跳转 ChatGPT 登录（手机上会被丢回首页）
  assert.doesNotMatch(page,/redirect\(chatGPTSignInPath/);});
test("ordinary details and random browsing remain distinct experiences",async()=>{const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");
  assert.match(page,/随机抽一枚/);
  assert.match(page,/换一换/);
  assert.match(page,/(?:randomMode|isRandom|randomBrowse|detailMode)/);
  assert.match(page,/(?:randomMode|isRandom|randomBrowse|detailMode)[\s\S]{0,5000}换一换/);
  assert.match(page,/(?:openDetail|openCover|selectCover)[\s\S]{0,300}(?:false|"detail"|'detail')/);
  assert.match(page,/(?:surpriseMe|openRandom|startShuffle)[\s\S]{0,500}(?:true|"random"|'random')/);});

test("random browsing uses a non-repeating round and handles one-item pools",async()=>{const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");
  assert.match(page,/(?:shuffle|remaining|randomQueue|randomPool|seenRandom)/i);
  assert.match(page,/(?:filter|includes|splice|shift)[\s\S]{0,400}(?:selected|\.id|current)/i);
  assert.match(page,/(?:length\s*(?:===|<=)\s*1|length\s*>\s*1)/);
  assert.match(page,/(?:disabled=\{[^}]*length|当前只有这一枚)/);
  assert.match(page,/(?:filtered|currentPool)/);
  assert.doesNotMatch(page,/const pool = filtered\.length \? filtered : covers/);});

test("random detail supports shuffle keyboard controls while Escape closes",async()=>{const page=await readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8");
  assert.match(page,/event\.key\s*===?\s*["']Escape["']/);
  assert.match(page,/event\.key\s*===?\s*["']ArrowRight["']/);
  assert.match(page,/(?:event\.key|event\.code)\s*===?\s*["'](?: |Space)["']/);
  assert.match(page,/(?:randomMode|isRandom|randomBrowse|detailMode)[\s\S]{0,500}(?:shuffle|nextRandom|changeRandom|换一换)/i);});

test("random detail actions keep labels intact and stack as full-width controls on narrow screens",async()=>{const [page,css]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  assert.match(page,/className="collect-action"/);assert.match(page,/className="listen-action"/);
  assert.match(css,/\.modal-actions button[\s\S]{0,500}white-space:\s*nowrap/);
  assert.match(css,/\.modal-actions a[\s\S]{0,500}white-space:\s*nowrap/);
  assert.match(css,/\.random-mode \.modal-actions \.listen-action[\s\S]{0,300}flex-basis:\s*100%/);
  assert.match(css,/@media \(max-width:\s*760px\)[\s\S]*\.modal-actions[\s\S]{0,250}grid-template-columns:\s*1fr/);
});

test("Cover Flow is a separate ordered browsing entry and component",async()=>{const [page,flow]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/CoverFlow.tsx",import.meta.url),"utf8")]);
  assert.match(page,/import\s+CoverFlow\s+from\s+["']\.\/CoverFlow["']/);
  assert.match(page,/封面流/);
  assert.match(page,/<CoverFlow\b/);
  assert.match(flow,/export default function CoverFlow|export function CoverFlow/);
  assert.match(flow,/(?:covers|items|visibleCovers)\.map/);
  assert.doesNotMatch(flow,/Math\.random/);
  assert.match(flow,/(?:currentIndex|activeIndex|index)/);
  assert.match(flow,/(?:offset|distance)[\s\S]{0,160}(?:<=\s*2|Math\.abs)/);});

test("Cover Flow exposes dialog, progress, keyboard, pointer, and current-item semantics",async()=>{const flow=await readFile(new URL("../app/CoverFlow.tsx",import.meta.url),"utf8");
  assert.match(flow,/role=["']dialog["']/);
  assert.match(flow,/aria-modal=["']true["']|aria-modal=\{true\}/);
  assert.match(flow,/aria-current/);
  assert.match(flow,/aria-live/);
  for(const key of ["ArrowLeft","ArrowRight","Enter","Escape"]) assert.match(flow,new RegExp(key));
  for(const handler of ["onPointerDown","onPointerMove","onPointerUp"]) assert.match(flow,new RegExp(handler));
  assert.match(flow,/(?:currentIndex|activeIndex|index)\s*\+\s*1/);
  assert.match(flow,/(?:covers|items)\.length/);});

test("Cover Flow styling preserves square art, perspective, touch gestures, and reduced motion",async()=>{const [flow,css]=await Promise.all([readFile(new URL("../app/CoverFlow.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  assert.match(flow,/cover-flow-/);
  assert.match(css,/\.cover-flow(?:__|-)/);
  assert.match(css,/perspective\s*:/);
  assert.match(css,/transform-style\s*:\s*preserve-3d/);
  assert.match(css,/touch-action\s*:\s*(?:pan-y|none)/);
  assert.match(css,/\.cover-flow(?:__|-)[\s\S]{0,2400}aspect-ratio\s*:\s*1/);
  assert.match(css,/\.cover-flow(?:__|-)[\s\S]{0,2600}object-fit\s*:\s*contain/);
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.cover-flow(?:__|-)/);});
test("Cover Flow background stays behind the interactive content",async()=>{const css=await readFile(new URL("../app/globals.css",import.meta.url),"utf8");
  assert.match(css,/\.cover-flow__backdrop[\s\S]{0,500}z-index:\s*0/);
  assert.match(css,/\.cover-flow__stage[\s\S]{0,500}z-index:\s*1/);
  assert.match(css,/\.cover-flow__meta[\s\S]{0,500}z-index:\s*1/);});
test("Cover Flow uses the compact issue-model scale and a clipped fading reflection",async()=>{const css=await readFile(new URL("../app/globals.css",import.meta.url),"utf8");
  assert.match(css,/\.cover-flow__card[\s\S]{0,900}translate\(-50%, calc\(-50% \+ 7vh\)\)[\s\S]{0,500}scale\(calc\(\.833333 - var\(--flow-abs\) \* \.133333\)\)/);
  assert.match(css,/\.cover-flow__reflection\s*\{[\s\S]{0,700}height:\s*28%[\s\S]{0,700}mask-image:\s*linear-gradient\(to bottom, rgba\(0,0,0,\.72\), transparent 72%\)[\s\S]{0,700}pointer-events:\s*none/);
  assert.match(css,/\.cover-flow__reflection img[\s\S]{0,400}object-position:\s*center bottom[\s\S]{0,400}transform:\s*scaleY\(-1\)/);});
test("Cover Flow top light illuminates only the centered presentation zone",async()=>{const css=await readFile(new URL("../app/globals.css",import.meta.url),"utf8");
  assert.match(css,/\.cover-flow__card\.is-current::before[\s\S]{0,2400}conic-gradient\(from 0deg at 50% -13%[\s\S]{0,1400}filter:\s*blur\(10px\)[\s\S]{0,1200}mask-image:\s*linear-gradient\(to bottom[\s\S]{0,900}bottom:\s*calc\(100% - 16px\)[\s\S]{0,600}z-index:\s*0/);
  assert.match(css,/\.cover-flow__card\.is-current::after[\s\S]{0,900}radial-gradient\(ellipse at center[\s\S]{0,700}top:\s*calc\(100% \+ 18px\)/);
  assert.match(css,/\.cover-flow__track[\s\S]{0,400}z-index:\s*1/);
  assert.match(css,/\.cover-flow__card\.is-current \.cover-flow__artwork::before[\s\S]{0,700}mix-blend-mode:\s*screen/);
  assert.match(css,/\.cover-flow__card\.is-current \.cover-flow__artwork[\s\S]{0,700}filter:\s*brightness\(1\.025\) saturate\(1\.02\)/);
  assert.match(css,/\.cover-flow__card:not\(\.is-current\)[\s\S]{0,300}brightness\(\.72\)/);});
test("collected check uses overlapping straight segments without a joint gap",async()=>{const css=await readFile(new URL("../app/globals.css",import.meta.url),"utf8");
  assert.match(css,/\.collect-symbol::before,[\s\S]{0,300}border-radius:\s*0[\s\S]{0,300}height:\s*1\.5px/);
  assert.match(css,/\.collect-symbol\.is-check::before[\s\S]{0,180}translate\(-8px, 1px\) rotate\(45deg\)[\s\S]{0,120}width:\s*8px/);
  assert.match(css,/\.collect-symbol\.is-check::after[\s\S]{0,180}translate\(-4px, -1px\) rotate\(-45deg\)[\s\S]{0,120}width:\s*13px/);});
test("footer removes all contributor content and styling",async()=>{const [page,css]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  for(const source of [page,css]) assert.doesNotMatch(source,/CONTRIBUTOR|contributor|花卷|千寻|Kaia/);
  assert.match(page,/<footer id="site-footer">/);assert.match(page,/从头回看/);
});
test("footer keeps a repeatable bounce without rendering easter-egg artwork",async()=>{const [page,bounce,css]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/FooterBounce.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  assert.match(page,/<\/footer>[\s\S]{0,100}<FooterBounce\s*\/>/);assert.match(bounce,/new IntersectionObserver/);assert.match(bounce,/observer\.disconnect\(\)/);
  assert.match(bounce,/footer\.classList\.add\("is-bouncing"\)/);assert.match(bounce,/footer\.classList\.remove\("is-bouncing"\)[\s\S]{0,100}runningRef\.current = false/);assert.match(bounce,/footer\.scrollIntoView\(\{[\s\S]{0,160}block:\s*"end"/);
  assert.doesNotMatch(bounce,/<svg|<path|<circle|footer-spiral/);assert.doesNotMatch(page,/footer-easter-egg|FooterSpiral/);
  assert.match(css,/\.footer-bounce-trigger[\s\S]{0,160}height:\s*clamp\(72px, 12vh, 120px\)/);assert.match(css,/@keyframes footer-bounce[\s\S]{0,400}translateY\(24px\)[\s\S]{0,400}translateY\(-6px\)[\s\S]{0,400}translateY\(2px\)[\s\S]{0,400}translateY\(0\)/);assert.match(css,/#site-footer\.is-bouncing[\s\S]{0,160}animation:\s*footer-bounce 900ms/);
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*#site-footer\.is-bouncing[\s\S]{0,80}animation:\s*none/);
});

test("legacy featured covers migration seeds the first volume while volume management becomes the editor",async()=>{const [migration,admin,featuredRoute,candidates,publicQuery,page]=await Promise.all([
  readFile(new URL("../drizzle/0004_featured_covers.sql",import.meta.url),"utf8"),
  readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8"),
  readFile(new URL("../app/api/admin/featured/route.ts",import.meta.url),"utf8"),
  readFile(new URL("../app/api/admin/candidates/route.ts",import.meta.url),"utf8"),
  readFile(new URL("../lib/public-cover-query.ts",import.meta.url),"utf8"),
  readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),
]);
  assert.match(migration,/featured_covers/);
  assert.match(migration,/CHECK\(slot BETWEEN 1 AND 4\)/);
  assert.match(admin,/封面库/);assert.match(admin,/卷管理/);assert.match(admin,/首页代表 4 枚/);assert.doesNotMatch(admin,/保存本期精选/);
  assert.match(admin,/\[0,1,2,3\]\.map/);
  assert.match(admin,/representativeIds/);
  assert.match(featuredRoute,/body\.ids\.length !== 4/);
  assert.match(featuredRoute,/new Set\(ids\)\.size !== 4/);
  assert.match(featuredRoute,/is_published=1/);
  assert.match(candidates,/featured_slot/);
  assert.match(publicQuery,/featuredItems/);
  assert.match(publicQuery,/ORDER BY f\.slot/);
  assert.match(page,/initialFeaturedItems\.length === 4/);
  assert.doesNotMatch(page,/setFeaturedCovers\(data\.featuredItems/);
  assert.match(page,/featuredCovers\.map/);
});

test("homepage server rendering uses live public data without seed or initial API refresh",async()=>{const [serverPage,clientPage,route,publicQuery]=await Promise.all([
  readFile(new URL("../app/page.tsx",import.meta.url),"utf8"),
  readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),
  readFile(new URL("../app/api/covers/route.ts",import.meta.url),"utf8"),
  readFile(new URL("../lib/public-cover-query.ts",import.meta.url),"utf8"),
]);
  assert.match(serverPage,/export const dynamic = "force-dynamic"/);
  assert.match(serverPage,/readPublicCovers\(\)/);
  assert.match(serverPage,/initialItems=\{initialItems\}/);
  assert.doesNotMatch(serverPage,/seedCovers/);
  assert.doesNotMatch(clientPage,/useEffect\(\(\) => \{\s*fetch\("\/api\/covers/);
  assert.doesNotMatch(clientPage,/seedCovers/);
  assert.match(clientPage,/内容暂时无法读取/);
  assert.match(clientPage,/重新读取/);
  assert.match(route,/readPublicCovers/);
  assert.match(publicQuery,/WHERE c\.is_published = 1/);
});

test("current volume representatives and minimum membership protect withdrawal and deletion",async()=>{const route=await readFile(new URL("../app/api/admin/curations/[id]/route.ts",import.meta.url),"utf8");
  assert.equal((route.match(/error:"current_volume_cover"/g)??[]).length,2);assert.match(route,/body\.isPublished===false/);assert.match(route,/currentRisk\.featured_slot/);assert.match(route,/member_count\)<=4/);
});

test("saving a volume preserves existing withdrawn members without allowing new withdrawn additions",async()=>{
  const {validateVolumeMembership}=await import("../lib/volume-membership.ts");
  const [adminReadRoute,adminSaveRoute]=await Promise.all([
    readFile(new URL("../app/api/admin/volumes/route.ts",import.meta.url),"utf8"),
    readFile(new URL("../app/api/admin/volumes/[id]/route.ts",import.meta.url),"utf8"),
  ]);
  const publishedIds=["cover-1","cover-2","cover-3","cover-4"];
  assert.match(adminReadRoute,/includeWithdrawnMembers:true/);
  assert.match(adminSaveRoute,/SELECT podcast_id FROM volume_members WHERE volume_id=\?/);
  assert.equal(validateVolumeMembership({memberIds:[...publishedIds,"withdrawn"],representativeIds:publishedIds,publishedIds,existingIds:[...publishedIds,"withdrawn"],requireFourPublished:true}),null);
  assert.equal(validateVolumeMembership({memberIds:[...publishedIds,"new-withdrawn"],representativeIds:publishedIds,publishedIds,existingIds:publishedIds,requireFourPublished:true}),"published_only");
  assert.equal(validateVolumeMembership({memberIds:[...publishedIds,"withdrawn"],representativeIds:["cover-1","cover-2","cover-3","withdrawn"],publishedIds,existingIds:[...publishedIds,"withdrawn"],requireFourPublished:true}),"four_required");
});

test("volumes have stable publish-time numbers, reusable membership, and a current setting",async()=>{const [migration,route,query,home,admin]=await Promise.all([
  readFile(new URL("../drizzle/0005_volumes.sql",import.meta.url),"utf8"),readFile(new URL("../app/api/admin/volumes/[id]/route.ts",import.meta.url),"utf8"),readFile(new URL("../lib/volumes.ts",import.meta.url),"utf8"),readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/admin/AdminDashboard.tsx",import.meta.url),"utf8")]);
  assert.match(migration,/CREATE TABLE IF NOT EXISTS volumes/);assert.match(migration,/CREATE TABLE IF NOT EXISTS volume_members/);assert.match(migration,/current_volume_id/);
  assert.match(migration,/ROW_NUMBER\(\) OVER \(ORDER BY c\.published_at ASC,c\.sort_order ASC,c\.podcast_id ASC\)/);assert.match(route,/MAX\(volume_number\)/);assert.match(route,/validateVolumeMembership/);assert.match(route,/membershipError/);
  assert.match(query,/LEFT JOIN published ON published\.podcast_id=vm\.podcast_id/);assert.match(query,/includeWithdrawnMembers/);assert.match(query,/fallbackRepresentatives/);assert.match(home,/initialCurrentVolume\.members\.slice\(0,12\)/);assert.match(home,/全部馆藏/);assert.match(home,/\/volumes\/\$\{volume\.number\}/);
  assert.match(admin,/新建草稿卷/);assert.match(admin,/发布并设为当前卷/);assert.match(admin,/恢复为往期卷/);
});

test("public navigation never runs schema or seed writes and reuses volume reads",async()=>{const [db,publicCovers,volumes,detailPage]=await Promise.all([
  readFile(new URL("../lib/db.ts",import.meta.url),"utf8"),readFile(new URL("../lib/public-covers.ts",import.meta.url),"utf8"),readFile(new URL("../lib/volumes.ts",import.meta.url),"utf8"),readFile(new URL("../app/volumes/[number]/page.tsx",import.meta.url),"utf8")]);
  assert.doesNotMatch(db,/ensureDatabase|CREATE TABLE|INSERT INTO podcasts|seedCovers/);
  assert.match(publicCovers,/const db = database\(\)/);assert.doesNotMatch(publicCovers,/ensureDatabase/);
  assert.match(volumes,/const db = database\(\)/);assert.match(volumes,/Promise\.all/);assert.doesNotMatch(volumes,/ensureDatabase/);
  assert.match(detailPage,/cache\(\(\) => readVolumes\(\)\)/);assert.equal((detailPage.match(/await readPageVolumes\(\)/g)??[]).length,2);assert.doesNotMatch(detailPage,/Promise\.all\(\[readVolumeByNumber/);
});

test("homepage uses three accessible top tabs with a non-interactive slot-machine placeholder",async()=>{const [page,server,css]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/page.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  assert.match(page,/role="tablist"/);assert.match(page,/当期卷/);assert.match(page,/全部馆藏/);assert.match(page,/播客老虎机/);assert.match(page,/role="tabpanel"/);assert.match(page,/aria-selected=\{activeTab===tab\.id\}/);assert.match(page,/ArrowLeft/);assert.match(page,/ArrowRight/);
  assert.match(page,/PODCAST SLOTS · COMING SOON/);assert.match(page,/即将开放/);assert.doesNotMatch(page,/spinSlots|slotResult|开始抽取/);
  assert.match(server,/searchParams:Promise<\{tab\?:string\}>/);assert.match(server,/initialTab=\{initialTab\}/);assert.match(css,/\.home-tabs button\[aria-selected="true"\]/);assert.match(css,/\[role="tabpanel"\]\[hidden\]\{display:none\}/);
});

test("current-volume stamps share the archive hover, accent layer, and pressed feedback",async()=>{const [page,css]=await Promise.all([readFile(new URL("../app/HomeClient.tsx",import.meta.url),"utf8"),readFile(new URL("../app/globals.css",import.meta.url),"utf8")]);
  assert.match(page,/className="volume-preview-item cover-button"[\s\S]{0,300}className="stamp-shadow"[\s\S]{0,160}className="stamp-perforation"/);
  assert.match(css,/\.stamp-shadow::after[\s\S]{0,220}background:\s*var\(--accent\)[\s\S]{0,220}opacity:\s*0/);assert.match(css,/\.cover-button:hover \.stamp-shadow::after[\s\S]{0,100}opacity:\s*0\.75/);
  assert.match(css,/\.cover-button:hover \.stamp-shadow[\s\S]{0,180}translate\(-3px, -4px\) rotate\(-0\.45deg\)/);assert.match(css,/\.cover-button:active \.stamp-shadow[\s\S]{0,120}translate\(0, 1px\) rotate\(0\)/);
  assert.match(css,/\.cover-card \.stamp-perforation,[\s\S]{0,80}\.volume-preview-item \.stamp-perforation/);assert.doesNotMatch(css,/\.volume-preview-item:hover>\.stamp-perforation/);
});
