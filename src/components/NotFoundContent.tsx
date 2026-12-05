import { HeroBackdrop } from "./blocks";
import { Button, Container } from "./ui";

/** 404 body shared by the root not-found (wrapped in SiteChrome) and the (site) not-found (inside the site layout). */
export function NotFoundContent() {
  return (
    <section className="grain relative isolate grid min-h-[86svh] place-items-center overflow-hidden pb-20 pt-32">
      <HeroBackdrop />
      <Container className="relative text-center">
        <p className="font-display text-[clamp(7rem,22vw,15rem)] leading-[0.8] text-gold/90">404</p>
        <h1 className="font-display mt-6 text-[clamp(2rem,4.4vw,3.4rem)] leading-tight text-fg">
          This story <span className="accent">didn&apos;t make the cut.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-[16.5px] leading-relaxed text-muted">The page you are looking for has moved or no longer exists.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button href="/">Back to home</Button>
          <Button href="/case-studies/" variant="outline">Explore our work</Button>
        </div>
      </Container>
    </section>
  );
}
