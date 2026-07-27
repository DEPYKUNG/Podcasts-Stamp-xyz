import assert from "node:assert/strict";
import test from "node:test";
import { handleAdminLogin } from "../lib/admin-login.ts";
import { ADMIN_COOKIE, safeEqual, tokenFingerprint } from "../lib/admin-session.ts";

function request(method = "POST", key = "secret") {
  const body = new URLSearchParams({ key });
  return new Request("https://example.test/admin/login", {
    method,
    body: method === "POST" ? body : undefined,
    headers: method === "POST" ? { "content-type": "application/x-www-form-urlencoded" } : undefined,
  });
}

test("admin login accepts only POST and never reads a query string secret", async () => {
  const response = await handleAdminLogin(
    new Request("https://example.test/admin/login?key=secret"),
    { token: "secret", consumeAttempt: async () => ({ allowed: true, retryAfter: 1 }) },
  );
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "POST");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("admin login returns the same failure for a wrong or unconfigured secret", async () => {
  const dependencies = { consumeAttempt: async () => ({ allowed: true, retryAfter: 1 }) };
  const wrong = await handleAdminLogin(request("POST", "wrong"), { ...dependencies, token: "secret" });
  const missing = await handleAdminLogin(request("POST", "secret"), dependencies);
  assert.equal(wrong.status, 403);
  assert.equal(missing.status, 403);
  assert.equal(await wrong.text(), await missing.text());
});

test("admin login issues a strict secure cookie and redirects after a valid form post", async () => {
  const response = await handleAdminLogin(request(), {
    token: "secret",
    consumeAttempt: async () => ({ allowed: true, retryAfter: 1 }),
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "/admin");
  assert.equal(response.headers.get("cache-control"), "no-store");
  const cookie = response.headers.get("set-cookie") ?? "";
  assert.match(cookie, new RegExp(`^${ADMIN_COOKIE}=${await tokenFingerprint("secret")}`));
  for (const flag of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/", "Max-Age=2592000"]) {
    assert.match(cookie, new RegExp(flag));
  }
  assert.doesNotMatch(cookie, /secret/);
});

test("admin login fails closed when rate-limit storage is unavailable", async () => {
  const response = await handleAdminLogin(request(), {
    token: "secret",
    consumeAttempt: async () => { throw new Error("D1 unavailable"); },
  });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("admin login returns retry metadata when rate limited", async () => {
  const response = await handleAdminLogin(request(), {
    token: "secret",
    consumeAttempt: async () => ({ allowed: false, retryAfter: 321 }),
  });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "321");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("secret comparison handles equal, different, and different-length values", () => {
  assert.equal(safeEqual("secret", "secret"), true);
  assert.equal(safeEqual("secret", "secrex"), false);
  assert.equal(safeEqual("secret", "short"), false);
});
