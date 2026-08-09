import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const wranglerBin = resolve(projectRoot, "node_modules/.bin/wrangler");
const builtConfig = resolve(projectRoot, "dist/server/wrangler.json");

async function unusedPort() {
  const server = createServer();
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  await new Promise((resolveClose) => server.close(resolveClose));
  return address.port;
}

async function run(command, args) {
  await new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, { cwd: projectRoot, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.on("error", rejectRun);
    child.on("exit", (code) => code === 0 ? resolveRun() : rejectRun(new Error(output)));
  });
}

async function withWorker({ config, persistTo }, check) {
  const port = await unusedPort();
  const child = spawn(wranglerBin, ["dev", "--config", config, "--persist-to", persistTo, "--port", String(port), "--ip", "127.0.0.1", "--show-interactive-dev-session=false", "--log-level=error"], {
    cwd: projectRoot,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  try {
    let response;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      try {
        response = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: "text/html" } });
        break;
      } catch {
        await new Promise((resolveWait) => setTimeout(resolveWait, 100));
      }
    }
    if (!response) throw new Error(`Worker did not start: ${output}`);
    await check(response);
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolveExit) => child.once("exit", resolveExit));
  }
}

test("homepage HTML directly contains current published database content without seed fallback", async () => {
  const state = await mkdtemp(join(tmpdir(), "podcast-stamp-live-"));
  try {
    await run(wranglerBin, ["d1", "execute", "site-creator-d1", "--config", builtConfig, "--local", "--persist-to", state, "--file", resolve(projectRoot, "tests/fixtures/homepage-live-data.sql"), "--yes"]);
    await withWorker({ config: builtConfig, persistTo: state }, async (response) => {
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /数据库当前封面/);
      assert.match(html, /只应由数据库首屏渲染/);
      assert.match(html, /<b>1<\/b> 枚已入册/);
      assert.doesNotMatch(html, /正面连接|小豆园子|小天章/);
      assert.doesNotMatch(html, /本期精选/);
      const origin = new URL(response.url).origin;
      const archiveHtml = await (await fetch(`${origin}/?tab=archive`, { headers: { accept: "text/html" } })).text();
      const slotHtml = await (await fetch(`${origin}/?tab=slot`, { headers: { accept: "text/html" } })).text();
      const volumeResponse = await fetch(`${origin}/volumes/1`, { headers: { accept: "text/html" } });
      const volumeHtml = await volumeResponse.text();
      assert.match(html, /id="home-tab-current"[^>]*aria-selected="true"/);
      assert.match(html, /id="home-panel-archive"[^>]*hidden/);
      assert.match(archiveHtml, /id="home-tab-archive"[^>]*aria-selected="true"/);
      assert.match(archiveHtml, /id="home-panel-current"[^>]*hidden/);
      assert.match(slotHtml, /id="home-tab-slot"[^>]*aria-selected="true"/);
      assert.match(slotHtml, /id="home-panel-slot"[^>]*role="tabpanel"[^>]*aria-labelledby="home-tab-slot"/);
      assert.equal(volumeResponse.status, 200);
      assert.match(volumeHtml, /数据库当前卷/);
      assert.match(volumeHtml, /数据库当前封面/);
    });
  } finally {
    await rm(state, { recursive: true, force: true });
  }
});

test("database failure renders an explicit retry state and never exposes seed covers", async () => {
  const state = await mkdtemp(join(tmpdir(), "podcast-stamp-failed-"));
  const configPath = join(state, "wrangler.json");
  const config = JSON.parse(await readFile(builtConfig, "utf8"));
  config.main = resolve(projectRoot, "dist/server/index.js");
  config.assets = { directory: resolve(projectRoot, "dist/client") };
  config.d1_databases = [];
  await writeFile(configPath, JSON.stringify(config));
  try {
    await withWorker({ config: configPath, persistTo: state }, async (response) => {
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /内容暂时无法读取/);
      assert.match(html, /重新读取/);
      assert.match(html, /当前馆藏没有成功载入/);
      assert.doesNotMatch(html, /数据库当前封面|正面连接|小豆园子|小天章/);
    });
  } finally {
    await rm(state, { recursive: true, force: true });
  }
});
