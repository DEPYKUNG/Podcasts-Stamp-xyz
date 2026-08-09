# 播客集邮册 · Podcast Stamp Album

一个由编者人工精选中文播客封面的轻量视觉索引，按设计语言（字体为主 / 图形符号 / 插画手绘 / 影像人像）归类。公开页提供搜索、筛选、随机抽取、详情和本地收藏体验；管理员在私有后台人工填写节目资料与封面链接。当前节目链接与封面来源以小宇宙为主，但产品品牌与收藏视野面向中文播客。

A human-curated visual index of Chinese podcast covers, grouped by design language, with search, filter, random-pick, detail, and device-local bookmark interactions. Current outbound links and artwork sources primarily come from Xiaoyuzhou; administrators manually enter podcast metadata and an external cover URL in the private desk.

## 数据边界 · Data boundaries

- 系统不请求小宇宙节目页、搜索接口或发现接口。节目主页链接只用于提取公开的 24 位节目 ID、跳转和归档关联。
- The system does not request Xiaoyuzhou podcast pages, search APIs, or discovery APIs. Podcast URLs are used only for their public 24-character IDs, outbound links, and archive association.
- 节目名称、主理人、简介与封面链接均由管理员人工填写；封面直接使用受控的外部 HTTPS 图片源。
- Podcast names, hosts, descriptions, and cover URLs are entered manually. Covers use allowlisted external HTTPS image sources directly.

## 架构 · Architecture

- D1 核心表：`podcasts`、`podcast_images`、`curations`、`volumes`、`volume_members` 和 `site_settings`。
- Core D1 tables: `podcasts`, `podcast_images`, `curations`, `volumes`, `volume_members`, and `site_settings`.
- 图片由管理员提供受控的外部 HTTPS 地址，不启用 R2。精确允许 `image.xyzcdn.net`、`static.xiaoyuzhoufm.com` 和 `bts-image.xyzcdn.net`；服务端会确认地址可访问且返回图片 MIME 类型。人工封面的 `podcast_images.source_type` 为 `admin_url`，历史 `public_page` 与 `seed` 数据保持不变。
- Admins provide allowlisted external HTTPS cover URLs; R2 is not enabled. Exact allowed hosts are `image.xyzcdn.net`, `static.xiaoyuzhoufm.com`, and `bts-image.xyzcdn.net`; the server verifies reachability and an image MIME type. Manual covers use `podcast_images.source_type = admin_url`, while historical `public_page` and `seed` records remain unchanged.

## 接口 · APIs

- `GET /api/covers`：公开精选，支持 `category`、`q`、`limit`、`offset`。
- `GET /api/admin/candidates`：候选、精选状态与历次采集任务，仅管理员。
- `POST /api/admin/podcasts`：通过 `action: "create-manual"` 人工写入节目、外部封面与精选信息，可立即发布或保存为已撤下，仅管理员。该路径不访问小宇宙。
- `POST /api/admin/curations/:id`：编辑并发布或撤下精选，仅管理员。
- `GET /api/volumes`、`GET /api/volumes/:number`：读取公开卷册与卷详情。
- `GET|POST /api/admin/volumes`、`PUT|DELETE /api/admin/volumes/:id`：创建、编排、发布与管理卷册，仅管理员。

管理员页面 `/admin` 使用 ChatGPT 登录，并在服务端严格匹配 `ADMIN_EMAIL`。

The `/admin` page uses ChatGPT sign-in and a server-side exact match against `ADMIN_EMAIL`.

## 配置 · Configuration

Sites 环境变量 / Sites environment variables:

- `ADMIN_EMAIL`：唯一管理员 ChatGPT 邮箱。
- `ADMIN_TOKEN`：管理员密钥，用于 ChatGPT 登录不可用的浏览器（如手机 Safari）。留空则该通道关闭。

### 管理员的两条登录通道 · Two admin sign-in channels

`/admin` 接受任一通道：

1. **ChatGPT 登录** —— 由 Sites 托管层注入 `oai-authenticated-user-email`，服务端与 `ADMIN_EMAIL` 精确匹配。
2. **密钥登录** —— 在 `/admin` 的密码表单中提交，校验通过后写入 httpOnly cookie（30 天）并返回后台；密钥不会进入网址或访问日志。

通道 2 的存在是因为 `/signin-with-chatgpt` 由托管层处理，在拿不到 ChatGPT 会话的浏览器上会被直接丢回首页。

cookie 中存放的是 `ADMIN_TOKEN` 的 SHA-256 指纹而非明文，比较使用定长算法。登录尝试通过 D1 按客户端摘要与全局双层限速，数据库不可用时密钥通道关闭。`ADMIN_TOKEN` 未设置时密钥通道整体关闭，已签发的 cookie 同时失效。`/admin/logout` 清除该 cookie。

`ADMIN_TOKEN` 请使用足够长的随机串（如 `openssl rand -hex 24`），并且只通过私密渠道传输——任何持有它的人都能进入后台。

## 本地开发 · Local development

需要 Node.js `>=22.13.0`。

```bash
npm install
npm run dev
npm run db:generate
npm run build
npm test
npm run lint
```

本地未注入 ChatGPT 身份头时，公开页仍可使用；`/admin` 会进入登录流程。本地 D1 需先应用 `drizzle/` 中的迁移。D1 不可用时，公开页显示明确的重试状态，不会把源码种子误当成线上数据。

## 分类迁移 · Category migration

分类维度已从题材（文化 / 生活 / 社会 / 叙事）改为设计语言（字体为主 / 图形符号 / 插画手绘 / 影像人像）。取值统一定义在 `lib/types.ts` 的 `CATEGORIES`，公开页、后台下拉与两个写接口的校验都引用它。

存量 D1 数据的迁移统一由 `drizzle/` 中的版本化 SQL 在部署时执行。`drizzle/0002_stamp_design_categories.sql` 会精确改写 12 条原始记录，其余仍持旧值的记录兜底为「字体为主」，需在 `/admin` 逐条复核。公开页面和 API 只读取已迁移的数据库，不再在每次请求中建表、写入种子或重复执行迁移检查。

Without local ChatGPT identity headers, the public page still works and `/admin` enters sign-in. Apply the versioned `drizzle/` migrations to local D1 first. If D1 is unavailable, the public page renders an explicit retry state instead of exposing source seeds as live data.

## 来源与权利 · Source and rights

节目名称、封面和相关标识归各自创作者与节目所有。本站为非商业设计索引，与小宇宙无官方关联；内容由管理员人工整理。权利人可通过项目仓库请求更正或移除。

Show names, artwork, and related marks belong to their creators and owners. This is a manually maintained, non-commercial design index with no official affiliation to Xiaoyuzhou. Rights holders may request corrections or removal through the repository.
