import { seedYearById } from "./covers";
import { ensureDatabase } from "./db";
import { queryPublicCovers } from "./public-cover-query";
import type { PublicCoverQuery, PublicCoversResult } from "./public-cover-query";
import { isCategory } from "./types";

export type { PublicCoverQuery, PublicCoversResult } from "./public-cover-query";

export async function readPublicCovers(query: PublicCoverQuery = {}): Promise<PublicCoversResult> {
  const db = await ensureDatabase();
  return queryPublicCovers(db, query, { isCategory, seedYearById });
}
