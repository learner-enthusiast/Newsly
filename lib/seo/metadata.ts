import type { Metadata } from "next";

export const SITE_NAME = "Newsly";
export const SITE_DESCRIPTION =
  "AI-ranked news for India, the world and your city, plus stock, ETF and mutual fund research.";

/** Served by `app/opengraph-image.tsx`. */
export const DEFAULT_SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Newsly — Know it first",
};

const TITLE_TEMPLATE = `%s — ${SITE_NAME}`;
const NO_INDEX = { index: false, follow: false } as const;

type ShareImage = { url: string; width?: number; height?: number; alt?: string };

type PageMetadataInput = {
  title: string;
  description: string;
  /** Canonical path, starting with `/`. */
  path: string;
  /** Use `title` as is, without the " — Newsly" suffix. */
  absoluteTitle?: boolean;
  image?: ShareImage;
  /** Set for stories: switches Open Graph to `article`. */
  article?: { publishedTime: string; section?: string };
};

/** Defaults for the root layout. Canonical stays per page: children would inherit it. */
export function rootMetadata(baseUrl: string): Metadata {
  return {
    metadataBase: new URL(baseUrl),
    applicationName: SITE_NAME,
    title: { default: SITE_NAME, template: TITLE_TEMPLATE },
    description: SITE_DESCRIPTION,
    robots: {
      index: true,
      follow: true,
      googleBot: { "max-image-preview": "large", "max-snippet": -1 },
    },
  };
}

/**
 * Title, canonical and complete share tags for a public page. Next.js replaces
 * `openGraph`/`twitter` whole instead of merging, so every page needs all of them.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  image = DEFAULT_SHARE_IMAGE,
  article,
}: PageMetadataInput): Metadata {
  const shareTitle = absoluteTitle ? title : TITLE_TEMPLATE.replace("%s", () => title);
  const shared = {
    siteName: SITE_NAME,
    locale: "en_IN",
    url: path,
    title: shareTitle,
    description,
    images: [image],
  };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: article
      ? { ...shared, type: "article", ...article }
      : { ...shared, type: "website" },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [image],
    },
  };
}

/** Signed-in or personal page: a title for the tab, nothing for search engines. */
export function privatePageMetadata(title: string, description?: string): Metadata {
  return { title, ...(description ? { description } : {}), robots: NO_INDEX };
}

/**
 * Same for a layout. A plain string title in a layout would drop the
 * " — Newsly" template for the pages below it, so it is restated here.
 */
export function privateSectionMetadata(title: string): Metadata {
  return {
    title: { default: title, template: TITLE_TEMPLATE },
    robots: NO_INDEX,
  };
}

/** Plain-text description, cut at a word boundary to fit a search result. */
export function toMetaDescription(text: string, maxLength = 160): string {
  const plain = text
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) {
    return plain;
  }
  const cut = plain.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.–—-]+$/, "")}…`;
}
