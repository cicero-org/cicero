export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  featured?: boolean;
};

/**
 * Static blog index content until a CMS or MDX source lands.
 * Post detail routes are CRT-170.
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'welcome-to-prospect-portfolio',
    title: 'Welcome to Prospect Portfolio',
    excerpt:
      'Why we built a market for potential — and what Pulse Rating means for how you scout.',
    date: '2026-03-01',
    featured: true,
  },
  {
    slug: 'how-we-think-about-pr',
    title: 'How we think about Pulse Rating',
    excerpt:
      'Stats meet sentiment. A short note on what moves PR and what does not.',
    date: '2026-02-18',
  },
  {
    slug: 'building-a-public-record',
    title: 'Building a public record',
    excerpt:
      'Your portfolio is a scouting report. Here is how to read one — and write yours.',
    date: '2026-02-04',
  },
];

export function formatBlogDate(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}
