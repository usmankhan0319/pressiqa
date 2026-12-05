import { LegalPage, legalMetadata } from "@/components/LegalPage";

export const revalidate = 60;

export function generateMetadata() {
  return legalMetadata("/terms-of-service/");
}

export default function Page() {
  return <LegalPage path="/terms-of-service/" />;
}
