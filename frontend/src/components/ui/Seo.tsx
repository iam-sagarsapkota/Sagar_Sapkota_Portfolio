/** React 19 hoists <title>/<meta>/<link> rendered anywhere into <head>. */
export function Seo({
  title,
  description,
  image,
  url,
}: {
  title: string;
  description?: string;
  image?: string | null;
  url?: string;
}) {
  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {image && <meta property="og:image" content={image} />}
      {url && <meta property="og:url" content={url} />}
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
      {url && <link rel="canonical" href={url} />}
    </>
  );
}

/** JSON-LD is a data block (not executed), so the CSP does not apply to it. */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json">{json}</script>;
}
