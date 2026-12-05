import { LegalPage, legalMetadata } from "@/components/LegalPage";

export const revalidate = 60;

export function generateMetadata() {
  return legalMetadata("/privacy-policy/");
}

export default function Page() {
  return <LegalPage path="/privacy-policy/" />;
}
