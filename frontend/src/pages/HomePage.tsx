import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo } from "react";
import { useOutletContext } from "react-router";

import {
  experienceQuery,
  ongoingQuery,
  projectsQuery,
  skillsQuery,
  testimonialsQuery,
} from "../api/public";
import type { SitePayload } from "../api/types";
import { About } from "../components/sections/About";
import { Experience } from "../components/sections/Experience";
import { Hero } from "../components/sections/Hero";
import { Ongoing } from "../components/sections/Ongoing";
import { Projects } from "../components/sections/Projects";
import { Skills } from "../components/sections/Skills";
import { Testimonials } from "../components/sections/Testimonials";
import { JsonLd, Seo } from "../components/ui/Seo";

// Form validation + Turnstile load only when needed (below the fold).
const Contact = lazy(() =>
  import("../components/sections/Contact").then((m) => ({ default: m.Contact })),
);

export function HomePage() {
  const site = useOutletContext<SitePayload>();
  const skills = useQuery(skillsQuery);
  const experience = useQuery(experienceQuery);
  const projects = useQuery(projectsQuery("", 1));
  const testimonials = useQuery(testimonialsQuery);
  const ongoing = useQuery(ongoingQuery);
  const { profile, settings, social_links } = site;
  const origin = window.location.origin;
  const shell = useMemo(
    () => ({
      profile,
      socials: social_links,
      skills: skills.data ?? [],
      experience: experience.data?.experience ?? [],
      projects: projects.data?.results ?? [],
    }),
    [profile, social_links, skills.data, experience.data, projects.data],
  );

  return (
    <>
      <Seo
        title={settings.site_title}
        description={settings.meta_description || profile.short_bio}
        image={settings.og_image}
        url={`${origin}/`}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: profile.full_name,
          jobTitle: profile.headline,
          email: profile.public_email ? `mailto:${profile.public_email}` : undefined,
          image: profile.avatar ?? undefined,
          url: origin,
          sameAs: social_links.filter((l) => l.url.startsWith("https://")).map((l) => l.url),
        }}
      />
      <Hero shell={shell} />
      <About
        profile={profile}
        projectCount={projects.data?.count ?? 0}
        techCount={skills.data?.reduce((n, c) => n + c.skills.length, 0) ?? 0}
      />
      {skills.data && <Skills categories={skills.data} />}
      {experience.data && <Experience data={experience.data} />}
      <Projects categories={skills.data ?? []} />
      {ongoing.data && ongoing.data.length > 0 && <Ongoing items={ongoing.data} />}
      {testimonials.data && <Testimonials items={testimonials.data} />}
      <Suspense fallback={<div id="contact" className="win min-h-[40rem]" />}>
        <Contact site={site} />
      </Suspense>
    </>
  );
}
