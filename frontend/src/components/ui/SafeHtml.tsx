/**
 * Renders rich text that the SERVER already sanitized with nh3 (allow-list).
 * This is the only component allowed to use dangerouslySetInnerHTML (ESLint
 * enforces it), and it must never receive client-built or unsanitized HTML.
 */
export function SafeHtml({ html, className = "" }: { html: string; className?: string }) {
  return <div className={`prose-safe ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
