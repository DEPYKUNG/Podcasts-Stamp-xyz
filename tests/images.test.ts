import assert from "node:assert/strict";
import test from "node:test";
import { validateCoverUrl, verifyRemoteCoverUrl } from "../lib/cover-url.ts";

test("cover URL validation accepts the three exact HTTPS image hosts", () => {
  for (const host of ["image.xyzcdn.net", "static.xiaoyuzhoufm.com", "bts-image.xyzcdn.net"]) {
    assert.deepEqual(validateCoverUrl(`https://${host}/cover.jpg`), { valid: true });
  }
});

test("cover URL validation rejects insecure, unlisted, credentialed, and non-square input", () => {
  assert.equal(validateCoverUrl("http://image.xyzcdn.net/cover.jpg").reason, "https_required");
  assert.equal(validateCoverUrl("https://example.com/cover.jpg").reason, "host_not_allowed");
  assert.equal(validateCoverUrl("https://user:pass@image.xyzcdn.net/cover.jpg").reason, "invalid_url");
  assert.equal(validateCoverUrl("https://image.xyzcdn.net/cover.jpg", 1600, 900).reason, "unexpected_ratio");
});

test("remote cover verification requires a reachable image MIME type", async () => {
  const imageFetch = (async () => new Response(null, { status: 200, headers: { "content-type": "image/jpeg" } })) as typeof fetch;
  const htmlFetch = (async () => new Response(null, { status: 200, headers: { "content-type": "text/html" } })) as typeof fetch;
  assert.deepEqual(await verifyRemoteCoverUrl("https://bts-image.xyzcdn.net/cover.jpg", imageFetch), { valid: true, contentType: "image/jpeg" });
  assert.equal((await verifyRemoteCoverUrl("https://image.xyzcdn.net/cover.jpg", htmlFetch)).reason, "not_an_image");
});
