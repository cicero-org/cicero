import { Button } from '@/components/ui/button';

export function AboutView() {
  return (
    <div className="flex flex-col gap-8 py-8 md:gap-10 md:py-10 lg:gap-12 lg:py-12">
      <section aria-label="About intro" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">About</span>
          <h1 className="font-display text-title text-foreground mt-2 lg:text-display lg:leading-[1.05]">
            Who built this, and why
          </h1>
        </div>
      </section>

      <section
        aria-label="Story and team"
        className="page-grid items-start gap-y-8 md:gap-y-10"
      >
        <article className="border-border col-span-4 border-t pt-4 md:col-span-8 lg:col-span-7">
          <h2 className="font-display text-heading text-foreground italic">
            The story
          </h2>
          <div className="mt-3 flex max-w-[65ch] flex-col gap-3">
            <p className="text-body text-muted-foreground">
              Prospect Portfolio started as a simple question: if you think a
              player is the next big thing, can you prove it — not with a hot
              take, but with a track record?
            </p>
            <p className="text-body text-muted-foreground">
              We turned that into a market. Pulse Rating blends on-court stats
              with online reputation so you can buy and sell belief in a
              prospect&apos;s potential. Your portfolio is the scouting report.
            </p>
            <p className="text-body text-muted-foreground">
              Courtside is the product you sign into. Combine is the data
              pipeline behind the scores. Together they make potential visible
              and tradable.
            </p>
          </div>
        </article>

        <aside className="border-border bg-card col-span-4 rounded-xl border p-5 md:col-span-8 lg:col-span-5">
          <span className="eyebrow text-muted-foreground">Team</span>
          <div className="mt-4 flex items-center gap-4">
            <div
              className="bg-muted border-border-strong size-16 shrink-0 rounded-full border"
              role="img"
              aria-label="Creator photo placeholder"
            />
            <div>
              <p className="font-display text-heading text-foreground">
                Noel Alfaro
              </p>
              <p className="text-body text-muted-foreground mt-0.5">
                Founder · Courtside
              </p>
            </div>
          </div>
        </aside>

        <div
          id="contact"
          className="border-border col-span-4 scroll-mt-20 border-t pt-4 md:col-span-8 lg:col-span-7"
        >
          <h2 className="font-display text-heading text-foreground italic">
            Contact
          </h2>
          <p className="text-body text-muted-foreground mt-3 max-w-[65ch]">
            Questions, feedback, or press — reach out and we&apos;ll get back to
            you.
          </p>
          <Button asChild className="mt-4">
            {/* Replace href with the real contact mailto when available. */}
            <a href="#contact">Email us</a>
          </Button>
        </div>
      </section>
    </div>
  );
}
