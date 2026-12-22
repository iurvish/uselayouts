import { BrowseExperience } from "@/components/browse/browse-experience";
import { loadComponentTags } from "@/lib/admin/components-fs";
import { browseItems } from "@/lib/browse/items";
import { getGithubStarCount } from "@/lib/github";
import { latestRank } from "@/lib/open/new-components";

export default async function BrowsePage() {
  const [tags, stars] = await Promise.all([
    loadComponentTags(),
    getGithubStarCount(),
  ]);
  // Stable sort: the rest stay alphabetical.
  const items = browseItems
    .map((item) => ({ ...item, tags: tags[item.slug] ?? [] }))
    .sort((a, b) => latestRank(a.slug) - latestRank(b.slug));
  return <BrowseExperience items={items} stars={stars} />;
}
