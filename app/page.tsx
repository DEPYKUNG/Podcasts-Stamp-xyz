import { readPublicCovers } from "../lib/public-covers";
import type { Cover } from "../lib/types";
import type { Volume } from "../lib/types";
import { attachVolumeReferences, readVolumes } from "../lib/volumes";
import HomeClient from "./HomeClient";
import type { HomeTab } from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function Home({searchParams}:{searchParams:Promise<{tab?:string}>}) {
  let initialItems: Cover[] = [];
  let initialFeaturedItems: Cover[] = [];
  let initialLoadFailed = false;
  let initialCurrentVolume: Volume | null = null;
  const requestedTab=(await searchParams).tab;
  const initialTab:HomeTab=requestedTab==="archive"||requestedTab==="slot"?requestedTab:"current";

  try {
    const [result, volumes] = await Promise.all([readPublicCovers(), readVolumes()]);
    initialItems = attachVolumeReferences(result.items, volumes);
    initialCurrentVolume = volumes.find((volume) => volume.isCurrent) ?? null;
    const byId = new Map(initialItems.map((cover) => [cover.id, cover]));
    if (initialCurrentVolume) initialCurrentVolume = { ...initialCurrentVolume, members: initialCurrentVolume.members.map((member) => byId.get(member.id) ?? member) };
    initialFeaturedItems = initialCurrentVolume?.representativeIds.map((id) => byId.get(id)).filter((cover): cover is Cover => Boolean(cover)) ?? result.featuredItems;
  } catch {
    initialLoadFailed = true;
  }

  return (
    <HomeClient
      initialItems={initialItems}
      initialFeaturedItems={initialFeaturedItems}
      initialLoadFailed={initialLoadFailed}
      initialCurrentVolume={initialCurrentVolume}
      initialTab={initialTab}
    />
  );
}
