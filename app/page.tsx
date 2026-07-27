import { readPublicCovers } from "../lib/public-covers";
import type { Cover } from "../lib/types";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  let initialItems: Cover[] = [];
  let initialFeaturedItems: Cover[] = [];
  let initialLoadFailed = false;

  try {
    const result = await readPublicCovers();
    initialItems = result.items;
    initialFeaturedItems = result.featuredItems;
  } catch {
    initialLoadFailed = true;
  }

  return (
    <HomeClient
      initialItems={initialItems}
      initialFeaturedItems={initialFeaturedItems}
      initialLoadFailed={initialLoadFailed}
    />
  );
}
