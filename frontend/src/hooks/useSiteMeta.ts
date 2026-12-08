import { useEffect } from "react";

import type { SitePayload } from "../api/types";

const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * Applies dashboard-controlled brand colors. Uses CSSOM setProperty (allowed
 * by the strict CSP, unlike injecting a <style> element). The dark theme
 * reads --brand-*; light mode keeps its own darker, contrast-checked values.
 */
export function useBrandColors(site: SitePayload | undefined) {
  useEffect(() => {
    if (!site) return;
    const root = document.documentElement.style;
    const { primary_color, accent_color } = site.settings;
    if (HEX.test(primary_color)) root.setProperty("--brand-primary", primary_color);
    if (HEX.test(accent_color)) root.setProperty("--brand-accent", accent_color);
  }, [site]);
}

/** Document title + meta description from SiteSettings. */
export function useDocumentMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    if (title) document.title = title;
    if (description !== undefined) {
      document.querySelector('meta[name="description"]')?.setAttribute("content", description);
    }
  }, [title, description]);
}
