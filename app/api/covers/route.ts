import { readPublicCovers } from "../../../lib/public-covers";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const q = url.searchParams.get("q")?.trim().slice(0,80) ?? "";
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 24, 1), 50);
    const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);
    const { items, featuredItems } = await readPublicCovers({ category, q, limit, offset });
    return Response.json({ items, featuredItems, limit, offset });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "covers_failed" }, { status: 503 }); }
}
