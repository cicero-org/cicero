import {
  BLOG_POSTS,
  formatBlogDate,
  type BlogPost,
} from '@/lib/blog-posts';

export function BlogIndexView() {
  const featured =
    BLOG_POSTS.find((p) => p.featured) ?? BLOG_POSTS[0] ?? null;
  const rest = BLOG_POSTS.filter((p) => p.slug !== featured?.slug);

  return (
    <div className="flex flex-col gap-8 py-8 md:gap-10 md:py-10 lg:gap-12 lg:py-12">
      <section aria-label="Blog intro" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Blog</span>
          <h1 className="font-display text-title text-foreground mt-2 lg:text-display lg:leading-[1.05]">
            What&apos;s new and worth reading
          </h1>
          <p className="text-body text-muted-foreground mt-3 max-w-[65ch]">
            Notes on Pulse Rating, the market, and how we scout potential.
          </p>
        </div>
      </section>

      {featured ? (
        <section aria-label="Featured post" className="page-grid">
          <article className="border-border bg-card col-span-4 overflow-hidden rounded-xl border md:col-span-8 lg:col-span-12">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div
                className="bg-muted border-border min-h-[180px] border-b lg:min-h-[240px] lg:border-r lg:border-b-0"
                role="img"
                aria-label="Featured post image placeholder"
              />
              <div className="flex flex-col justify-center gap-3 p-5 md:p-6 lg:p-8">
                <time
                  dateTime={featured.date}
                  className="num text-muted-foreground text-sm"
                >
                  {formatBlogDate(featured.date)}
                </time>
                <h2 className="font-display text-title text-foreground">
                  {featured.title}
                </h2>
                <p className="text-body text-muted-foreground max-w-[48ch]">
                  {featured.excerpt}
                </p>
                <p className="text-body text-muted-foreground text-sm">
                  Full post coming soon.
                </p>
              </div>
            </div>
          </article>
        </section>
      ) : null}

      <section aria-label="Post list" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <span className="eyebrow text-muted-foreground">More posts</span>
          {rest.length === 0 ? (
            <p className="text-body text-muted-foreground mt-4">
              No other posts yet.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col">
              {rest.map((post) => (
                <PostListItem key={post.slug} post={post} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function PostListItem({ post }: { post: BlogPost }) {
  return (
    <li className="border-border border-t py-5 first:border-t-0 first:pt-0">
      <time
        dateTime={post.date}
        className="num text-muted-foreground text-sm"
      >
        {formatBlogDate(post.date)}
      </time>
      <h3 className="font-display text-heading text-foreground mt-1">
        {post.title}
      </h3>
      <p className="text-body text-muted-foreground mt-2 max-w-[48ch]">
        {post.excerpt}
      </p>
    </li>
  );
}
