export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  featured?: boolean;
};

/**
 * Planned topics for the blog index until posts ship (CRT-170).
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'welcome-to-prospect-portfolio',
    title: 'Welcome to Prospect Portfolio',
    excerpt:
      'Why we built a market for potential — and what Pulse Rating means for how you scout.',
    featured: true,
  },
  {
    slug: 'how-we-think-about-pr',
    title: 'How we think about Pulse Rating',
    excerpt:
      'A short note on what moves Pulse Rating today — game stats — and what is coming next.',
  },
  {
    slug: 'building-a-public-record',
    title: 'Building a public record',
    excerpt:
      'Your portfolio is a scouting report. Here is how to read one — and write yours.',
  },
];
