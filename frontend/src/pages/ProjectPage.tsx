import { useQuery } from "@tanstack/react-query";
import { FaArrowLeft, FaGithub, FaUpRightFromSquare } from "react-icons/fa6";
import { Link, useOutletContext, useParams } from "react-router";

import { ApiError } from "../api/client";
import { projectQuery } from "../api/public";
import type { SitePayload } from "../api/types";
import { SafeHtml } from "../components/ui/SafeHtml";
import { Seo } from "../components/ui/Seo";
import { SkillIcon } from "../components/ui/SkillIcon";
import { dateRange } from "../lib/format";
import { NotFoundPage } from "./NotFoundPage";

export function ProjectPage() {
  const { slug = "" } = useParams();
  const site = useOutletContext<SitePayload>();
  const { data: p, error, isPending } = useQuery(projectQuery(slug));

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;
  if (isPending || !p) return <div className="min-h-svh" aria-busy="true" />;

  return (
    <article className="container-page pt-36 pb-24">
      <Seo title={`${p.title} — ${site.profile.full_name}`} description={p.summary} image={p.cover_image} url={`${window.location.origin}/projects/${p.slug}`} />
      <Link to="/#work" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
        <FaArrowLeft aria-hidden /> All projects
      </Link>
      <h1 className="mt-6 max-w-[18ch] font-display text-[clamp(2.5rem,7vw,5rem)] font-bold [font-stretch:85%]">{p.title}</h1>
      {p.summary && <p className="mt-5 max-w-[60ch] text-xl text-muted">{p.summary}</p>}
      <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 text-sm">
        {p.role && (
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="font-medium">{p.role}</dd>
          </div>
        )}
        {p.start_date && (
          <div>
            <dt className="text-muted">When</dt>
            <dd className="font-medium">{dateRange(p.start_date, p.end_date)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        {p.live_url && (
          <a href={p.live_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <FaUpRightFromSquare aria-hidden /> Visit live site
          </a>
        )}
        {p.repo_url && (
          <a href={p.repo_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            <FaGithub aria-hidden /> View source
          </a>
        )}
      </div>
      {p.cover_image && (
        <img src={p.cover_image} alt="" width={1200} height={750} className="mt-12 w-full rounded-3xl object-cover" />
      )}
      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_16rem]">
        <SafeHtml html={p.description} className="max-w-[68ch] text-lg" />
        {p.tech_stack.length > 0 && (
          <aside aria-labelledby="stack-title">
            <h2 id="stack-title" className="font-display text-lg font-semibold">Built with</h2>
            <ul className="mt-4 grid gap-3">
              {p.tech_stack.map((t) => (
                <li key={t.id} className="flex items-center gap-3">
                  <SkillIcon slug={t.icon_slug} name={t.name} size={22} /> {t.name}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
      {p.gallery.length > 0 && (
        <section aria-label="Gallery" className="mt-16 grid gap-6 sm:grid-cols-2">
          {p.gallery.map((img) => (
            <figure key={img.id}>
              <img src={img.image} alt={img.alt_text} loading="lazy" className="w-full rounded-2xl" />
              {img.caption && <figcaption className="mt-2 text-sm text-muted">{img.caption}</figcaption>}
            </figure>
          ))}
        </section>
      )}
    </article>
  );
}
