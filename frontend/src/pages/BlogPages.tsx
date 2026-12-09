import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext, useParams } from "react-router";

import { ApiError } from "../api/client";
import { blogPostQuery, blogQuery } from "../api/public";
import type { SitePayload } from "../api/types";
import { SafeHtml } from "../components/ui/SafeHtml";
import { Seo } from "../components/ui/Seo";
import { NotFoundPage } from "./NotFoundPage";

const longDate = new Intl.DateTimeFormat("en", { dateStyle: "long" });

export function BlogListPage() {
  const site = useOutletContext<SitePayload>();
  const { data } = useQuery(blogQuery);
  return (
    <section className="win mt-12" data-focused="true">
      <div className="win-bar" aria-hidden="true">
        <span>ls ~/writing</span>
      </div>
      <div className="win-body">
        <Seo title={`Writing — ${site.profile.full_name}`} />
        <h1 className="section-title">Writing</h1>
        {data && data.length === 0 && <p className="mt-8 text-muted">No posts yet.</p>}
        <ul className="mt-12 grid gap-10">
          {data?.map((post) => (
            <li key={post.id} className="max-w-[65ch]">
              <p className="font-mono text-xs text-primary">
                {longDate.format(new Date(post.published_at))}
              </p>
              <h2 className="mt-1 text-xl font-semibold">
                <Link to={`/blog/${post.slug}`} className="hover:text-primary">
                  {post.title}
                </Link>
              </h2>
              {post.excerpt && <p className="mt-2 text-muted">{post.excerpt}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BlogPostPage() {
  const { slug = "" } = useParams();
  const site = useOutletContext<SitePayload>();
  const { data: post, error } = useQuery(blogPostQuery(slug));
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  if (!post) return <div className="min-h-svh" aria-busy="true" />;
  return (
    <article className="win mt-12" data-focused="true">
      <div className="win-bar" aria-hidden="true">
        <span className="truncate">less ~/writing/{post.slug}.md</span>
      </div>
      <div className="win-body">
        <Seo
          title={`${post.title} — ${site.profile.full_name}`}
          description={post.excerpt}
          image={post.cover}
        />
        <p className="font-mono text-xs text-primary">
          {longDate.format(new Date(post.published_at))}
        </p>
        <h1 className="mt-2 max-w-[24ch] text-[clamp(1.85rem,5vw,3.25rem)] font-extrabold tracking-[-0.03em]">
          {post.title}
        </h1>
        <SafeHtml html={post.content} className="mt-10 max-w-[68ch] text-lg" />
      </div>
    </article>
  );
}
