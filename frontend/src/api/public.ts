import { queryOptions } from "@tanstack/react-query";

import { api } from "./client";
import type {
  BlogPost,
  BlogPostSummary,
  ExperiencePayload,
  OngoingProject,
  ProjectDetail,
  ProjectPage,
  SitePayload,
  SkillCategory,
  Testimonial,
} from "./types";

const minutes = (n: number) => n * 60_000;

export const siteQuery = queryOptions({
  queryKey: ["public", "site"],
  queryFn: () => api<SitePayload>("/public/site/"),
  staleTime: minutes(5),
});

export const skillsQuery = queryOptions({
  queryKey: ["public", "skills"],
  queryFn: () => api<SkillCategory[]>("/public/skills/"),
  staleTime: minutes(5),
});

export const experienceQuery = queryOptions({
  queryKey: ["public", "experience"],
  queryFn: () => api<ExperiencePayload>("/public/experience/"),
  staleTime: minutes(5),
});

export const projectsQuery = (tech: string, page = 1) =>
  queryOptions({
    queryKey: ["public", "projects", tech, page],
    queryFn: () => {
      const qs = new URLSearchParams({ page: String(page) });
      if (tech) qs.set("tech", tech);
      return api<ProjectPage>(`/public/projects/?${qs}`);
    },
    staleTime: minutes(5),
  });

export const projectQuery = (slug: string) =>
  queryOptions({
    queryKey: ["public", "project", slug],
    queryFn: () => api<ProjectDetail>(`/public/projects/${encodeURIComponent(slug)}/`),
    staleTime: minutes(5),
  });

export const ongoingQuery = queryOptions({
  queryKey: ["public", "ongoing"],
  queryFn: () => api<OngoingProject[]>("/public/ongoing/"),
  staleTime: minutes(5),
});

export const testimonialsQuery = queryOptions({
  queryKey: ["public", "testimonials"],
  queryFn: () => api<Testimonial[]>("/public/testimonials/"),
  staleTime: minutes(5),
});

export const blogQuery = queryOptions({
  queryKey: ["public", "blog"],
  queryFn: () => api<BlogPostSummary[]>("/public/blog/"),
  staleTime: minutes(5),
});

export const blogPostQuery = (slug: string) =>
  queryOptions({
    queryKey: ["public", "blog", slug],
    queryFn: () => api<BlogPost>(`/public/blog/${encodeURIComponent(slug)}/`),
    staleTime: minutes(5),
  });

export interface ContactInput {
  name: string;
  email: string;
  subject?: string;
  message: string;
  website?: string;
  turnstile_token: string;
}

export const sendContact = (input: ContactInput) =>
  api<{ ok: true }>("/public/contact/", { method: "POST", body: input });
