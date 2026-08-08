import { seedYearById } from "./covers";
import { database } from "./db";
import { queryPublicCovers } from "./public-cover-query";
import type { PublicCoverQuery, PublicCoversResult } from "./public-cover-query";
import { isCategory } from "./types";

export type { PublicCoverQuery, PublicCoversResult } from "./public-cover-query";

export async function readPublicCovers(query: PublicCoverQuery = {}): Promise<PublicCoversResult> {
  const db = database();
  return queryPublicCovers(db, query, { isCategory, seedYearById });
}
