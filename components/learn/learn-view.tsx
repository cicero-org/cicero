import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';

const TOC = [
  { id: 'what-pr-is', label: 'What PR is', short: 'What PR is' },
  { id: 'buying-and-selling', label: 'Buying and selling', short: 'Buying' },
  { id: 'how-prices-move', label: 'How prices move', short: 'Prices move' },
  { id: 'faq', label: 'FAQ', short: 'FAQ' },
] as const;

const EXPLAINERS = [
  {
    id: 'what-pr-is',
    title: 'What PR is',
    body: [
      'Pulse Rating (PR) is a live score for a player’s potential. It combines on-court stats with sentiment from how people talk about them online.',
      'A higher PR means the market currently prices that prospect as stronger. Numbers use Geist Mono so you can scan them as data.',
    ],
  },
  {
    id: 'buying-and-selling',
    title: 'Buying and selling',
    body: [
      'You buy when you believe a player’s PR will rise, and sell when you think the market has gone too far.',
      'Your portfolio is a public track record of those calls — scouting with skin in the game, not tips.',
    ],
  },
  {
    id: 'how-prices-move',
    title: 'How prices move',
    body: [
      'Prices move when PR moves: breakout nights, injuries, draft buzz, and shifts in online reputation all feed the score.',
      'Watch the chart and the change label together. Color alone never tells the story — arrows and signs do.',
    ],
  },
] as const;

const FAQ = [
  {
    q: 'What is Prospect Portfolio?',
    a: 'A web app where you invest in NBA players’ potential through Pulse Rating — game stats plus online reputation — and build a public record of your calls.',
  },
  {
    q: 'What dictates a player’s Pulse Rating?',
    a: 'Recent performance and social sentiment. Positivity and strong play push PR up; negativity and poor stretches pull it down.',
  },
  {
    q: 'Is this real money?',
    a: 'No. Prospect Portfolio is a simulation market for proving your eye for talent. Portfolio value is for comparison, not cash.',
  },
  {
    q: 'Why did we build this?',
    a: 'To make public belief about a player’s potential visible and tradable — so you can show your work when you call the next big thing.',
  },
] as const;

export function LearnView() {
  return (
    <div className="flex flex-col gap-8 py-8 md:gap-10 md:py-10 lg:gap-12 lg:py-12">
      <section aria-label="Learn intro" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Learn</span>
          <h1 className="font-display text-title text-foreground mt-2 lg:text-display lg:leading-[1.05]">
            How the market works
          </h1>
          <p className="text-body text-muted-foreground mt-3 max-w-[65ch]">
            Pulse Rating, buying and selling, and how prices move — the basics
            before you build a portfolio.
          </p>
        </div>
      </section>

      {/* Mobile / tablet: chip TOC */}
      <nav
        aria-label="On this page"
        className="page-grid lg:hidden"
      >
        <div className="col-span-4 md:col-span-8">
          <span className="eyebrow text-muted-foreground">On this page</span>
          <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TOC.map((item) => (
              <li key={item.id} className="shrink-0">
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
        {/* Desktop sticky TOC */}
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
