# 节目封面邮局 · Podcast Cover Post Office

一个由管理员人工精选小宇宙播客封面的轻量视觉索引。公开页保留原有 12 个种子节目以及搜索、分类、随机抽取、详情和本地收藏体验；管理员可在私有后台粘贴小宇宙节目主页，读取封面并立即发布。

A human-curated visual index of Xiaoyuzhou podcast covers. The public archive preserves its original twelve seeds and its search, category, random-pick, detail, and device-local bookmark interactions. An administrator can paste a Xiaoyuzhou podcast URL, review its cover metadata, and publish it immediately.

## 数据边界 · Data boundaries

- 只使用小宇宙自身未受限的发现接口和公开节目页，不使用第三方目录或节目 ID 清单。
- The collector uses only unrestricted Xiaoyuzhou discovery surfaces and public podcast pages. It does not source show lists from third-party directories.
- 不绕过登录、验证码、签名或访问限制；遇到 `401`、`403` 或 `429` 会终止该批次并记录状态。
- It never bypasses login, CAPTCHA, signatures, or access controls. A `401`, `403`, or `429` stops the current batch and records the outcome.
- “持续发现”不承诺覆盖平台内不可搜索、未公开或需要私人权限的节目。
- “Continuous discovery” does not imply access to private, unsearchable, or otherwise undisclosed shows.

## 架构 · Architecture

- `PodcastDiscoverySource` 隔离发现、搜索和节目详情；首个实现是 `XiaoyuzhouClientSource`。
- `PodcastDiscoverySource` isolates discovery, search, and detail fetching; `XiaoyuzhouClientSource` is the first implementation.
- D1 表：`podcasts`、`podcast_images`、`curations`、`crawl_runs` 和防重放用的 `ingest_nonces`。
- D1 tables: `podcasts`, `podcast_images`, `curations`, `crawl_runs`, and replay-protection `ingest_nonces`.
- 图片继续使用受控 HTTPS 源地址，不启用 R2。允许域名目前为 `image.xyzcdn.net` 和 `static.xiaoyuzhoufm.com`。
- Covers remain on allowlisted HTTPS source URLs; R2 is not enabled. Current image hosts are `image.xyzcdn.net` and `static.xiaoyuzhoufm.com`.
- `CoverUrlProvider` 行为由 `resolveCoverUrl` 实现：未来后台 API 可覆盖当前图片地址，失败时保留最后有效地址。
- `resolveCoverUrl` implements the cover-provider boundary: a future backend API may override the current URL, while failures retain the last valid URL.

## 接口 · APIs

- `GET /api/covers`：公开精选，支持 `category`、`q`、`limit`、`offset`。
- `GET /api/admin/candidates`：候选、精选状态与历次采集任务，仅管理员。
- `GET /api/admin/search?q=`：按节目名称请求小宇宙搜索，仅管理员。
- `POST /api/admin/podcasts`：预览公开节目页，或连同精选信息创建并立即发布，仅管理员。
- `POST /api/admin/curations/:id`：编辑并发布或撤下精选，仅管理员。
- `POST /api/ingest/podcasts`、`POST /api/ingest/runs`：HMAC 签名采集写入。

管理员页面 `/admin` 使用 ChatGPT 登录，并在服务端严格匹配 `ADMIN_EMAIL`。采集请求使用 `timestamp.bodyHash` 的 HMAC-SHA256 签名，5 分钟过期，拒绝重复正文、超过 100 条或 512 KB 的批次。

The `/admin` page uses ChatGPT sign-in and a server-side exact match against `ADMIN_EMAIL`. Ingest requests sign `timestamp.bodyHash` with HMAC-SHA256, expire after five minutes, and reject replayed bodies and batches over 100 records or 512 KB.

## 自动采集 · Scheduled ingestion

`.github/workflows/weekly-ingest.yml` 每周二运行，也支持手动恢复。脚本以低并发和随机间隔访问，默认单次最多 20 个源请求，并将游标写入 `.ingest-cursor.json` 供下次继续。初始回填与每周增量使用同一安全上限。

`.github/workflows/weekly-ingest.yml` runs every Tuesday and supports manual recovery. The client uses low concurrency and randomized delays, defaults to twenty source requests per run, and persists `.ingest-cursor.json` for continuation. Initial backfill uses the same bounded path.

## 配置 · Configuration

Sites 环境变量 / Sites environment variables:

- `ADMIN_EMAIL`：唯一管理员 ChatGPT 邮箱。
- `INGEST_SECRET`：采集签名密钥。
- `XIAOYUZHOU_BACKEND_API_URL`、`XIAOYUZHOU_BACKEND_API_TOKEN`：可选，未来封面地址覆盖源。

GitHub Secrets:

- `SITE_URL`：已部署 Sites 地址。
- `INGEST_SECRET`：与 Sites 中完全相同的密钥。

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

节目名称、封面和相关标识归各自创作者与节目所有。本站为非商业设计索引，与小宇宙无官方关联；数据每周尝试更新。权利人可通过项目仓库请求更正或移除。

Show names, artwork, and related marks belong to their creators and owners. This is a non-commercial design index with no official affiliation to Xiaoyuzhou. Updates are attempted weekly; rights holders may request corrections or removal through the repository.
