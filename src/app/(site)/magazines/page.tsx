import type { Metadata } from "next";
import { SimpleGrid } from "@/components/Filterable";
import { IndexPage } from "@/components/IndexPage";
import { pageMetadata } from "@/components/seo";
import { getSettings, listPublications, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/magazines/"));
}

export default async function PublicationsIndex() {
  const [page, pubs, settings] = await Promise.all([requirePage("/magazines/"), listPublications(), getSettings()]);
  const items = pubs.map((p) => ({ href: p.href, title: p.name, text: p.text }));
  return (
    <IndexPage
      page={page}
      label="Publications"
      stats={settings.stats}
      listTitle={`Get featured in ${items.length} leading publications`}
      listIntro="From global business titles to lifestyle, tech, and trade press. Pick a publication to see how we approach coverage there. Pressiqa is an independent agency, not affiliated with these outlets."
      keep={(s) => s.items.some((i) => i.href?.startsWith("/case-studies/"))}
    >
      <SimpleGrid items={items} placeholder="Search publications" />
    </IndexPage>
  );
}
