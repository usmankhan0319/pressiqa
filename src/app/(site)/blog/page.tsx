import type { Metadata } from "next";
import { PostFilter } from "@/components/Filterable";
import { IndexPage } from "@/components/IndexPage";
import { NewsletterForm } from "@/components/NewsletterForm";
import { pageMetadata } from "@/components/seo";
import { Eyebrow } from "@/components/ui";
import { getSettings, listPosts, requireFeature, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/blog/"));
}

export default async function BlogIndex() {
  await requireFeature("blog");
  const [page, posts, settings] = await Promise.all([requirePage("/blog/"), listPosts(), getSettings()]);
  return (
    <IndexPage page={page} label="Insights" heroImage={false} marquee={false}>
      <h2 className="sr-only">All articles</h2>
      <PostFilter posts={posts} />
      <aside aria-labelledby="nl-title" className="mt-24 grid gap-8 rounded-[8px] border border-line-strong bg-surface p-8 md:grid-cols-[1fr_1fr] md:items-center md:p-12">
        <div>
          <Eyebrow>Newsletter</Eyebrow>
          <h2 id="nl-title" className="font-display mt-5 text-[clamp(1.9rem,3.2vw,2.6rem)] leading-[1.08] text-fg">
            Get new articles <span className="accent">in your inbox.</span>
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">Practical PR, media, and visibility advice from the Shehriqa team. Unsubscribe anytime.</p>
        </div>
        <NewsletterForm source="blog" email={settings.contact.email} />
      </aside>
    </IndexPage>
  );
}
