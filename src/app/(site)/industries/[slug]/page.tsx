import { detailRoute } from "@/components/DetailPage";

const route = detailRoute("industries");

// Slugs come from the CMS at build time; new published slugs render on demand.
export const dynamicParams = true;
export const revalidate = 60;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
