import { detailRoute } from "@/components/DetailPage";
import { requireFeature } from "@/lib/content";

const route = detailRoute("case-studies");

// Slugs come from the CMS at build time; new published slugs render on demand.
export const dynamicParams = true;
export const revalidate = 60;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
type PageProps = Parameters<typeof route.Page>[0];

/** Case studies are behind the `caseStudies` feature toggle (Admin → Configuration). */
export default async function CaseStudyPage(props: PageProps) {
  await requireFeature("caseStudies");
  return route.Page(props);
}
