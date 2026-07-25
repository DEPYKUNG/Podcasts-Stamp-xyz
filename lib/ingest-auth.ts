const encoder = new TextEncoder();
export async function sha256Hex(value: string) { const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value)); return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2,"0")).join(""); }
export async function hmacHex(secret: string, value: string) { const key = await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]); const bytes = await crypto.subtle.sign("HMAC",key,encoder.encode(value)); return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2,"0")).join(""); }
function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let diff = 0; for (let i=0;i<a.length;i++) diff |= a.charCodeAt(i)^b.charCodeAt(i); return diff === 0; }
export async function verifyIngestSignature(request: Request, body: string, secret?: string) {
  if (!secret) return { ok:false as const, status:503, error:"ingest_not_configured" };
  if (encoder.encode(body).byteLength > 512_000) return { ok:false as const, status:413, error:"batch_too_large" };
  const timestamp = request.headers.get("x-ingest-timestamp") ?? "";
  const signature = request.headers.get("x-ingest-signature") ?? "";
  const time = Number(timestamp);
  if (!Number.isFinite(time) || Math.abs(Date.now() - time) > 5 * 60_000) return { ok:false as const, status:401, error:"stale_request" };
  const bodyHash = await sha256Hex(body);
  const expected = await hmacHex(secret, `${timestamp}.${bodyHash}`);
  if (!safeEqual(signature, expected)) return { ok:false as const, status:401, error:"invalid_signature" };
  return { ok:true as const, bodyHash };
}
