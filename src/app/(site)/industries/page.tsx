import type { Metadata } from "next";
import { SimpleGrid } from "@/components/Filterable";
import { IndexPage } from "@/components/IndexPage";
import { pageMetadata } from "@/components/seo";
import { getSettings, listPages, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/industries/"));
}

export default async function IndustriesIndex() {
  const [page, industries, settings] = await Promise.all([requirePage("/industries/"), listPages("industry"), getSettings()]);
  const listed = page.sections.find((s) => s.items.filter((i) => i.href?.startsWith("/industries/")).length > 10)?.items ?? [];
  const items = industries
    .map((p) => {
      const l = listed.find((x) => x.href === p.href);
      return { href: p.href, title: l?.title ?? p.name, text: l?.text[0] ?? p.text };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
  return (
    <IndexPage
      page={page}
      label="Industries"
      stats={settings.stats}
      listTitle={`PR expertise across ${items.length} sectors`}
      listIntro="Every industry speaks a different language. Find yours to see the outlets, audiences, and angles we use."
      keep={(s) => s.items.some((i) => i.href?.startsWith("/case-studies/"))}
    >
      <SimpleGrid items={items} placeholder="Search industries, e.g. fintech" />
    </IndexPage>
  );
}
