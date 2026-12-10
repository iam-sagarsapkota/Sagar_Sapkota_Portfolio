/**
 * Declarative description of every dashboard-editable model (spec §5).
 * One generic screen renders the list, reorder, publish toggle and form.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "boolean"
  | "date"
  | "datetime"
  | "url"
  | "email"
  | "color"
  | "image"
  | "pdf"
  | "list"
  | "skill-icon"
  | "social-icon"
  | "select"
  | "fk"
  | "m2m";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  max?: number;
  min?: number;
  options?: { value: string; label: string }[];
  /** for fk / m2m: resource to load options from, and which field to show */
  source?: { resource: string; labelKey: string };
  aspect?: number; // default crop aspect for images
}

export interface ResourceDef {
  key: string; // admin-api path segment
  title: string;
  singular: string;
  titleKey: string;
  subtitleKey?: string;
  orderable: boolean;
  publishable: boolean;
  fields: FieldDef[];
}

const https = "Must start with https://";

export const RESOURCES: ResourceDef[] = [
  {
    key: "projects",
    title: "Projects",
    singular: "project",
    titleKey: "title",
    subtitleKey: "summary",
    orderable: true,
    publishable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      {
        name: "slug",
        label: "URL slug",
        type: "text",
        required: true,
        max: 140,
        help: "Lowercase words joined by hyphens, e.g. invoice-platform",
      },
      { name: "summary", label: "Summary", type: "textarea", max: 300 },
      { name: "description", label: "Description", type: "richtext" },
      { name: "cover_image", label: "Cover image", type: "image", aspect: 16 / 10 },
      {
        name: "tech_stack",
        label: "Tech stack",
        type: "m2m",
        source: { resource: "skills", labelKey: "name" },
      },
      { name: "tags", label: "Tags", type: "m2m", source: { resource: "tags", labelKey: "name" } },
      { name: "live_url", label: "Live site", type: "url", help: https },
      { name: "repo_url", label: "Source code", type: "url", help: https },
      { name: "role", label: "Your role", type: "text", max: 120 },
      { name: "start_date", label: "Started", type: "date" },
      { name: "end_date", label: "Finished", type: "date" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "completed", label: "Completed" },
          { value: "in_progress", label: "In progress" },
          { value: "archived", label: "Archived" },
        ],
      },
      { name: "is_featured", label: "Featured", type: "boolean" },
    ],
  },
  {
    key: "project-images",
    title: "Project gallery",
    singular: "image",
    titleKey: "caption",
    orderable: true,
    publishable: true,
    fields: [
      {
        name: "project",
        label: "Project",
        type: "fk",
        required: true,
        source: { resource: "projects", labelKey: "title" },
      },
      { name: "image", label: "Image", type: "image", required: true },
      { name: "caption", label: "Caption", type: "text", max: 200 },
      {
        name: "alt_text",
        label: "Alt text",
        type: "text",
        max: 200,
        help: "Describe the image for screen-reader users",
      },
    ],
  },
  {
    key: "skill-categories",
    title: "Skill categories",
    singular: "category",
    titleKey: "name",
    orderable: true,
    publishable: true,
    fields: [{ name: "name", label: "Name", type: "text", required: true, max: 60 }],
  },
  {
    key: "skills",
    title: "Skills",
    singular: "skill",
    titleKey: "name",
    orderable: true,
    publishable: true,
    fields: [
      {
        name: "category",
        label: "Category",
        type: "fk",
        required: true,
        source: { resource: "skill-categories", labelKey: "name" },
      },
      { name: "name", label: "Name", type: "text", required: true, max: 60 },
      { name: "icon_slug", label: "Icon", type: "skill-icon" },
      { name: "is_featured", label: "Show as a project filter", type: "boolean" },
    ],
  },
  {
    key: "experience",
    title: "Experience",
    singular: "role",
    titleKey: "role",
    subtitleKey: "company",
    orderable: true,
    publishable: true,
    fields: [
      { name: "company", label: "Company", type: "text", required: true, max: 120 },
      { name: "role", label: "Role", type: "text", required: true, max: 120 },
      { name: "location", label: "Location", type: "text", max: 120 },
      { name: "start_date", label: "Started", type: "date", required: true },
      {
        name: "end_date",
        label: "Finished",
        type: "date",
        help: "Leave empty if this is your current role",
      },
      { name: "description", label: "Description", type: "textarea" },
      { name: "achievements", label: "Achievements", type: "list", help: "One per line" },
      {
        name: "technologies",
        label: "Technologies",
        type: "m2m",
        source: { resource: "skills", labelKey: "name" },
      },
      { name: "company_logo", label: "Company logo", type: "image", aspect: 1 },
    ],
  },
  {
    key: "education",
    title: "Education",
    singular: "entry",
    titleKey: "degree",
    subtitleKey: "institution",
    orderable: true,
    publishable: true,
    fields: [
      { name: "institution", label: "Institution", type: "text", required: true, max: 160 },
      { name: "degree", label: "Degree", type: "text", required: true, max: 120 },
      { name: "field", label: "Field of study", type: "text", max: 120 },
      { name: "start_date", label: "Started", type: "date" },
      { name: "end_date", label: "Finished", type: "date" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  {
    key: "certifications",
    title: "Certifications",
    singular: "certification",
    titleKey: "name",
    subtitleKey: "issuer",
    orderable: true,
    publishable: true,
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 160 },
      { name: "issuer", label: "Issuer", type: "text", required: true, max: 120 },
      { name: "issue_date", label: "Issued", type: "date" },
      { name: "credential_url", label: "Credential link", type: "url", help: https },
      { name: "badge_image", label: "Badge", type: "image", aspect: 1 },
    ],
  },
  {
    key: "ongoing-projects",
    title: "Ongoing projects",
    singular: "ongoing project",
    titleKey: "title",
    subtitleKey: "repo",
    orderable: true,
    publishable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 120 },
      {
        name: "repo",
        label: "GitHub repository",
        type: "text",
        required: true,
        max: 200,
        help: "A public repo: owner/name, or paste its github.com link. Its latest commits show on the site.",
      },
      { name: "description", label: "Short description", type: "textarea", max: 500 },
      {
        name: "progress",
        label: "Progress (0–100 %)",
        type: "number",
        min: 0,
        max: 100,
        help: "How close to done it is. Shown as a progress bar.",
      },
    ],
  },
  {
    key: "testimonials",
    title: "Testimonials",
    singular: "testimonial",
    titleKey: "author_name",
    subtitleKey: "company",
    orderable: true,
    publishable: true,
    fields: [
      { name: "author_name", label: "Name", type: "text", required: true, max: 120 },
      { name: "author_role", label: "Role", type: "text", max: 120 },
      { name: "company", label: "Company", type: "text", max: 120 },
      { name: "quote", label: "Quote", type: "textarea", required: true, max: 1500 },
      { name: "avatar", label: "Photo", type: "image", aspect: 1 },
    ],
  },
  {
    key: "social-links",
    title: "Social links",
    singular: "link",
    titleKey: "platform",
    subtitleKey: "url",
    orderable: true,
    publishable: true,
    fields: [
      { name: "platform", label: "Platform name", type: "text", required: true, max: 40 },
      {
        name: "url",
        label: "Link",
        type: "text",
        required: true,
        max: 300,
        help: "https:// link, or mailto: for email",
      },
      { name: "icon_slug", label: "Icon", type: "social-icon" },
    ],
  },
  {
    key: "blog-posts",
    title: "Blog posts",
    singular: "post",
    titleKey: "title",
    subtitleKey: "excerpt",
    orderable: false,
    publishable: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 160 },
      { name: "slug", label: "URL slug", type: "text", required: true, max: 160 },
      { name: "excerpt", label: "Excerpt", type: "textarea", max: 300 },
      { name: "content", label: "Content", type: "richtext" },
      { name: "cover", label: "Cover image", type: "image", aspect: 16 / 9 },
      { name: "tags", label: "Tags", type: "m2m", source: { resource: "tags", labelKey: "name" } },
      {
        name: "published_at",
        label: "Publish date",
        type: "datetime",
        help: "Posts appear once this time has passed",
      },
    ],
  },
  {
    key: "tags",
    title: "Tags",
    singular: "tag",
    titleKey: "name",
    orderable: false,
    publishable: false,
    fields: [
      { name: "name", label: "Name", type: "text", required: true, max: 40 },
      { name: "slug", label: "Slug", type: "text", required: true, max: 40 },
    ],
  },
];

export const PROFILE_FIELDS: FieldDef[] = [
  { name: "full_name", label: "Full name", type: "text", max: 120 },
  { name: "headline", label: "Headline", type: "text", max: 160 },
  {
    name: "hero_tagline_list",
    label: "Rotating hero phrases",
    type: "list",
    help: "One per line, up to 12",
  },
  { name: "short_bio", label: "Short bio", type: "textarea", max: 500 },
  { name: "long_bio", label: "About text", type: "richtext" },
  { name: "public_email", label: "Public email", type: "email", help: "Shown on the site" },
  { name: "phone", label: "Phone", type: "text", max: 32 },
  { name: "show_phone", label: "Show phone on the site", type: "boolean" },
  { name: "location", label: "Location", type: "text", max: 120 },
  { name: "years_of_experience", label: "Years of experience", type: "number", min: 0, max: 60 },
  { name: "available_for_work", label: "Available for work", type: "boolean" },
  { name: "avatar", label: "Photo", type: "image", aspect: 4 / 5 },
  { name: "resume_pdf", label: "CV (PDF)", type: "pdf" },
];

export const SITE_FIELDS: FieldDef[] = [
  { name: "site_title", label: "Site title", type: "text", max: 120 },
  { name: "meta_description", label: "Search description", type: "textarea", max: 300 },
  { name: "og_image", label: "Social share image", type: "image", aspect: 1200 / 630 },
  { name: "favicon", label: "Favicon", type: "image", aspect: 1 },
  { name: "primary_color", label: "Primary color", type: "color" },
  { name: "accent_color", label: "Accent color", type: "color" },
  {
    name: "contact_recipient_email",
    label: "Send contact messages to",
    type: "email",
    help: "Private: never shown on the site",
  },
  { name: "contact_form_enabled", label: "Contact form open", type: "boolean" },
  { name: "analytics_enabled", label: "Analytics enabled", type: "boolean" },
  {
    name: "maintenance_mode",
    label: "Maintenance mode",
    type: "boolean",
    help: "Hides the public site behind a short notice",
  },
];
