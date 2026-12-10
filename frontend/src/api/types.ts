export interface SiteSettings {
  site_title: string;
  meta_description: string;
  og_image: string | null;
  favicon: string | null;
  primary_color: string;
  accent_color: string;
  maintenance_mode: boolean;
  analytics_enabled: boolean;
  contact_form_enabled: boolean;
}

export interface Profile {
  full_name: string;
  headline: string;
  short_bio: string;
  long_bio: string;
  public_email: string;
  phone: string | null;
  location: string;
  years_of_experience: number;
  avatar: string | null;
  resume_pdf: string | null;
  available_for_work: boolean;
  hero_tagline_list: string[];
}

export interface SocialLink {
  platform: string;
  url: string;
  icon_slug: string;
}

export interface SitePayload {
  settings: SiteSettings;
  profile: Profile;
  social_links: SocialLink[];
  turnstile_site_key: string;
}

export interface Skill {
  id: number;
  name: string;
  icon_slug: string;
  is_featured: boolean;
}

export interface SkillCategory {
  id: number;
  name: string;
  skills: Skill[];
}

export interface Experience {
  id: number;
  company: string;
  role: string;
  location: string;
  start_date: string;
  end_date: string | null;
  description: string;
  achievements: string[];
  technologies: Skill[];
  company_logo: string | null;
}

export interface Education {
  id: number;
  institution: string;
  degree: string;
  field: string;
  start_date: string | null;
  end_date: string | null;
  description: string;
}

export interface Certification {
  id: number;
  name: string;
  issuer: string;
  issue_date: string | null;
  credential_url: string;
  badge_image: string | null;
}

export interface ExperiencePayload {
  experience: Experience[];
  education: Education[];
  certifications: Certification[];
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
}

export interface ProjectSummary {
  id: number;
  title: string;
  slug: string;
  summary: string;
  cover_image: string | null;
  tech_stack: Skill[];
  tags: Tag[];
  live_url: string;
  repo_url: string;
  is_featured: boolean;
  status: "completed" | "in_progress" | "archived";
}

export interface ProjectDetail extends ProjectSummary {
  description: string;
  role: string;
  start_date: string | null;
  end_date: string | null;
  gallery: { id: number; image: string; caption: string; alt_text: string }[];
}

export interface ProjectPage {
  count: number;
  page: number;
  num_pages: number;
  results: ProjectSummary[];
}

export interface Commit {
  sha: string;
  message: string;
  date: string | null;
  url: string;
}

export interface OngoingProject {
  id: number;
  title: string;
  description: string;
  progress: number;
  repo: string;
  repo_url: string;
  /** null when GitHub couldn't be reached and nothing is cached yet */
  github: { commits: Commit[]; total_commits: number; last_commit_at: string | null } | null;
}

export interface Testimonial {
  id: number;
  author_name: string;
  author_role: string;
  company: string;
  quote: string;
  avatar: string | null;
}

export interface BlogPostSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  cover: string | null;
  tags: Tag[];
  published_at: string;
}

export interface BlogPost extends BlogPostSummary {
  content: string;
}

export interface Me {
  authenticated: boolean;
  otp_verified: boolean;
  username: string | null;
  is_staff?: boolean;
}
