import type { Metadata } from "next";
import { LinkCard } from "@/components/cards";
import { IndexPage } from "@/components/IndexPage";
import { pageMetadata } from "@/components/seo";
import { getSettings, listServices, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/services/"));
}

export default async function ServicesIndex() {
  const [page, services, settings] = await Promise.all([requirePage("/services/"), listServices(), getSettings()]);
  return (
    <IndexPage
      page={page}
      label="Services"
      stats={settings.stats}
      listTitle={`${services.length} PR services designed to make you unstoppable`}
      listIntro="Pick one channel or combine them. Every service is built around the outcome you want: leads, investors, speaking invitations, or search visibility."
      keep={(s) => /services-counter|repeated-content|home-industries/.test(s.cls)}
    >
      <div className="hairline-grid sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => (
          <LinkCard key={s.href} href={s.href} title={s.name} text={s.summary} image={s.image} index={i} cta={`Explore ${s.name}`} />
        ))}
      </div>
    </IndexPage>
  );
}
