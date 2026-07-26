# 节目封面邮局 · Podcast Cover Post Office

一个由管理员人工精选小宇宙播客封面的轻量视觉索引。公开页提供搜索、分类、随机抽取、详情和本地收藏体验；管理员在私有后台人工填写节目资料与封面链接。

A human-curated visual index of Xiaoyuzhou podcast covers with search, category, random-pick, detail, and device-local bookmark interactions. Administrators manually enter podcast metadata and an external cover URL in the private desk.

## 数据边界 · Data boundaries

- 系统不请求小宇宙节目页、搜索接口或发现接口。节目主页链接只用于提取公开的 24 位节目 ID、跳转和归档关联。
- The system does not request Xiaoyuzhou podcast pages, search APIs, or discovery APIs. Podcast URLs are used only for their public 24-character IDs, outbound links, and archive association.
- 节目名称、主理人、简介与封面链接均由管理员人工填写；封面直接使用受控的外部 HTTPS 图片源。
- Podcast names, hosts, descriptions, and cover URLs are entered manually. Covers use allowlisted external HTTPS image sources directly.

## 架构 · Architecture

- D1 表：`podcasts`、`podcast_images` 和 `curations`。
- D1 tables: `podcasts`, `podcast_images`, and `curations`.
- 图片由管理员提供受控的外部 HTTPS 地址，不启用 R2。精确允许 `image.xyzcdn.net`、`static.xiaoyuzhoufm.com` 和 `bts-image.xyzcdn.net`；服务端会确认地址可访问且返回图片 MIME 类型。人工封面的 `podcast_images.source_type` 为 `admin_url`，历史 `public_page` 与 `seed` 数据保持不变。
- Admins provide allowlisted external HTTPS cover URLs; R2 is not enabled. Exact allowed hosts are `image.xyzcdn.net`, `static.xiaoyuzhoufm.com`, and `bts-image.xyzcdn.net`; the server verifies reachability and an image MIME type. Manual covers use `podcast_images.source_type = admin_url`, while historical `public_page` and `seed` records remain unchanged.

## 接口 · APIs

- `GET /api/covers`：公开精选，支持 `category`、`q`、`limit`、`offset`。
- `GET /api/admin/candidates`：候选、精选状态与历次采集任务，仅管理员。
- `POST /api/admin/podcasts`：通过 `action: "create-manual"` 人工写入节目、外部封面与精选信息，可立即发布或保存为已撤下，仅管理员。该路径不访问小宇宙。
- `POST /api/admin/curations/:id`：编辑并发布或撤下精选，仅管理员。

管理员页面 `/admin` 使用 ChatGPT 登录，并在服务端严格匹配 `ADMIN_EMAIL`。

The `/admin` page uses ChatGPT sign-in and a server-side exact match against `ADMIN_EMAIL`.

## 配置 · Configuration

Sites 环境变量 / Sites environment variables:

- `ADMIN_EMAIL`：唯一管理员 ChatGPT 邮箱。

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

本地未注入 ChatGPT 身份头时，公开页仍可使用；`/admin` 会进入登录流程。D1 不可用时，公开页自动回退到原 12 个种子精选，不会出现空邮册。

Without local ChatGPT identity headers, the public page still works and `/admin` enters sign-in. If D1 is unavailable, the public page falls back to the original twelve curated seeds instead of rendering an empty archive.

## 来源与权利 · Source and rights

节目名称、封面和相关标识归各自创作者与节目所有。本站为非商业设计索引，与小宇宙无官方关联；内容由管理员人工整理。权利人可通过项目仓库请求更正或移除。

Show names, artwork, and related marks belong to their creators and owners. This is a manually maintained, non-commercial design index with no official affiliation to Xiaoyuzhou. Rights holders may request corrections or removal through the repository.
