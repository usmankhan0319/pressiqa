import type { Metadata } from "next";
import { CaseFilter } from "@/components/Filterable";
import { IndexPage } from "@/components/IndexPage";
import { pageMetadata } from "@/components/seo";
import { getSettings, listCaseStudies, requireFeature, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/case-studies/"));
}

export default async function CaseStudiesIndex() {
  await requireFeature("caseStudies");
  const [page, cases, settings] = await Promise.all([requirePage("/case-studies/"), listCaseStudies(), getSettings()]);
  return (
    <IndexPage
      page={page}
      label="Case Studies"
      stats={settings.stats}
      listTitle="Our case studies offer nothing less than success"
      listIntro="Real clients, the features they earned, and the measurable growth that followed. Filter by category or search by name or outlet."
      keep={(s) => /home-industries/.test(s.cls)}
    >
      <CaseFilter cases={cases} />
    </IndexPage>
  );
}
