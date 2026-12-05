import type { Metadata } from "next";
import { SimpleGrid } from "@/components/Filterable";
import { IndexPage } from "@/components/IndexPage";
import { pageMetadata } from "@/components/seo";
import { getSettings, listPages, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/locations/"));
}

export default async function LocationsIndex() {
  const [page, locations, settings] = await Promise.all([requirePage("/locations/"), listPages("location"), getSettings()]);
  const items = locations.map((p) => ({ href: p.href, title: p.name, text: p.title })).sort((a, b) => a.title.localeCompare(b.title));
  return (
    <IndexPage
      page={page}
      label="Locations"
      stats={settings.stats}
      listTitle={`PR support in ${items.length} markets`}
      listIntro="Local market knowledge with national and international media reach. Find your city or state."
      keep={(s) => s.items.some((i) => i.href?.startsWith("/services/"))}
    >
      <SimpleGrid items={items} placeholder="Search your city or state" />
    </IndexPage>
  );
}
