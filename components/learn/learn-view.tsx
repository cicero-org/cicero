import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

const TOC = [
  { id: 'what-pr-is', label: 'What PR is', short: 'What PR is' },
  { id: 'whats-live', label: "What's live", short: "What's live" },
  { id: 'whats-coming', label: "What's coming", short: 'Coming' },
  { id: 'faq', label: 'FAQ', short: 'FAQ' },
] as const;

const EXPLAINERS = [
  {
    id: 'what-pr-is',
    title: 'What PR is',
    body: [
      'Pulse Rating (PR) is a live score for a player’s on-court potential, built from game stats. Higher PR means stronger recent production in the numbers we have today.',
      'Online sentiment is planned as a second input. It is not in the score yet.',
    ],
  },
  {
    id: 'whats-live',
    title: "What's live",
    body: [
      'Browse players, follow scouts, and read live ratings, season averages, and game logs.',
      'Explore ranks prospects by PR and recent change. Those numbers come from the Combine pipeline, not from a simulated market.',
    ],
  },
  {
    id: 'whats-coming',
    title: "What's coming",
    body: [
      'Watchlists, buying, and selling are not live. Buttons on player pages are placeholders until trading ships.',
      'When they do, your public profile will be a track record of those calls — scouting with skin in the game, not tips. Prospect Portfolio is a simulation, not real money.',
    ],
  },
] as const;

const FAQ = [
  {
    q: 'What is Prospect Portfolio?',
    a: 'A web app for following NBA players through Pulse Rating — a live stats-based score — and, later, building a public record of your calls.',
  },
  {
    q: 'What dictates a player’s Pulse Rating today?',
    a: 'Recent on-court stats. Sentiment from online reputation is coming and is not in PR yet.',
  },
  {
    q: 'Can I buy and sell players?',
    a: 'Not yet. Trading, watchlists, and sentiment are coming. Stats and ratings are live.',
  },
  {
    q: 'Is this real money?',
    a: 'No. Prospect Portfolio is a simulation. When trading ships, portfolio value is for comparison, not cash.',
  },
  {
    q: 'Why did we build this?',
    a: 'To make belief about a player’s potential visible — first as ratings, later as a public track record when you call the next big thing.',
  },
] as const;

export function LearnView() {
  return (
    <div className="flex flex-col gap-8 py-8 md:gap-10 md:py-10 lg:gap-12 lg:py-12">
      <section aria-label="Learn intro" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Learn</span>
          <h1 className="font-display text-title text-foreground mt-2 lg:text-display lg:leading-[1.05]">
            How Pulse Rating works
          </h1>
          <p className="text-body text-muted-foreground mt-3 max-w-[65ch]">
            Stats and ratings are live. Sentiment, watchlists, and trading are
            coming. This is a simulation — not real money.
          </p>
        </div>
      </section>

      <nav
        aria-label="On this page"
        className="page-grid lg:hidden"
      >
        <div className="col-span-4 md:col-span-8">
          <span className="eyebrow text-muted-foreground">On this page</span>
          <ul className="mt-3 flex flex-wrap gap-2">
            {TOC.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={cn(
                    'border-border text-body text-muted-foreground hover:border-border-strong hover:text-foreground inline-flex h-8 items-center rounded-md border px-3 whitespace-nowrap transition-[color,border-color] duration-100 ease',
                  )}
                >
                  <span className="md:hidden">{item.short}</span>
                  <span className="hidden md:inline">{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="page-grid items-start gap-y-10">
        <nav
          aria-label="Table of contents"
          className="border-border sticky top-20 col-span-3 hidden self-start border-t pt-4 lg:block"
        >
          <span className="eyebrow text-muted-foreground">Contents</span>
          <ul className="mt-3 flex flex-col gap-2">
            {TOC.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="text-body text-muted-foreground hover:text-foreground transition-[color] duration-100 ease"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-4 flex flex-col gap-10 md:col-span-8 lg:col-span-8 lg:col-start-5">
          <section aria-label="Explainers" className="flex flex-col gap-10">
            {EXPLAINERS.map((section) => (
              <article
                key={section.id}
                id={section.id}
                className="border-border scroll-mt-20 border-t pt-4"
              >
                <h2 className="font-display text-heading text-foreground italic">
                  {section.title}
                </h2>
                <div className="mt-3 flex max-w-[65ch] flex-col gap-3">
                  {section.body.map((para) => (
                    <p key={para} className="text-body text-muted-foreground">
                      {para}
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </section>

          <section
            id="faq"
            aria-label="FAQ"
            className="border-border scroll-mt-20 border-t pt-4"
          >
            <h2 className="font-display text-heading text-foreground italic">
              FAQ
            </h2>
            <Accordion type="single" collapsible className="mt-2 w-full max-w-[65ch]">
              {FAQ.map((item, i) => (
                <AccordionItem
                  key={item.q}
                  value={`item-${i}`}
                  className="border-border"
                >
                  <AccordionTrigger className="text-body text-foreground font-medium hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-body text-muted-foreground">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
      </div>
    </div>
  );
}
