import Image from 'next/image';
import { Button } from '@/components/ui/button';

const TEAM = [
  {
    name: 'Noel Alfaro',
    role: 'Founder · Courtside & Combine',
    github: 'https://github.com/noelalfaro',
    avatar: 'https://avatars.githubusercontent.com/u/56320635?v=4',
  },
  {
    name: 'Bryan Diaz',
    role: 'Founder · Combine',
    github: 'https://github.com/bddiaz',
    avatar: 'https://avatars.githubusercontent.com/u/47636873?v=4',
  },
] as const;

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
              We turned that into a live rating. Pulse Rating is built from
              on-court stats today. Sentiment from online reputation, plus
              watchlists and trading, are coming next.
            </p>
            <p className="text-body text-muted-foreground">
              Courtside is the product you sign into. Combine is the pipeline
              that computes the rating; Courtside reads it. Together they make
              potential visible — and, later, tradable as a public record.
            </p>
          </div>
        </article>

        <aside className="border-border bg-card col-span-4 rounded-xl border p-5 md:col-span-8 lg:col-span-5">
          <span className="eyebrow text-muted-foreground">Team</span>
          <ul className="mt-4 flex flex-col gap-5">
            {TEAM.map((person) => (
              <li key={person.github} className="flex items-center gap-4">
                <a
                  href={person.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border-border-strong shrink-0 overflow-hidden rounded-full border"
                >
                  <Image
                    src={person.avatar}
                    alt=""
                    width={64}
                    height={64}
                    className="size-16"
                  />
                </a>
                <div>
                  <a
                    href={person.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-heading text-foreground hover:text-brand-text underline-offset-4 hover:underline"
                  >
                    {person.name}
                  </a>
                  <p className="text-body text-muted-foreground mt-0.5">
                    {person.role}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <div
          id="contact"
          className="border-border col-span-4 scroll-mt-20 border-t pt-4 md:col-span-8 lg:col-span-7"
        >
          <h2 className="font-display text-heading text-foreground italic">
            Contact
          </h2>
          <p className="text-body text-muted-foreground mt-3 max-w-[65ch]">
            Questions, feedback, or just wanna reach out? Find me on X
            (Twitter).
          </p>
          <Button asChild className="mt-4">
            <a
              href="https://x.com/cipotenoel"
              target="_blank"
              rel="noopener noreferrer"
            >
              Message on X
            </a>
          </Button>
        </div>
      </section>
    </div>
  );
}
