import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo/metadata";
import type { SerializedNewsStory } from "@/services/news/newsRequestTypes";

export type JsonLdObject = Record<string, unknown>;

function publisher(baseUrl: string): JsonLdObject {
  return {
    "@type": "Organization",
    "@id": `${baseUrl}/#organization`,
    name: SITE_NAME,
    url: `${baseUrl}/`,
    logo: {
      "@type": "ImageObject",
      url: `${baseUrl}/apple-icon`,
      width: 180,
      height: 180,
    },
  };
}

export function siteStructuredData(baseUrl: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      publisher(baseUrl),
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        url: `${baseUrl}/`,
        inLanguage: "en",
        publisher: { "@id": `${baseUrl}/#organization` },
      },
    ],
  };
}

type StoryForStructuredData = Pick<
  SerializedNewsStory,
  | "id"
  | "title"
  | "category"
  | "createdAt"
  | "imageUrl"
  | "isUserCreated"
  | "sourceUrls"
>;

export function storyStructuredData(
  baseUrl: string,
  story: StoryForStructuredData,
  description: string,
): JsonLdObject {
  const url = `${baseUrl}/newsStory/${story.id}`;
  const image = httpsImageUrl(story.imageUrl);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${url}#article`,
        mainEntityOfPage: url,
        headline: story.title,
        description,
        articleSection: story.category,
        // `createdAt` is when Newsly published it; `publishedAt` is the source article's
        // date. `updatedAt` also moves on votes, so there is no reliable modified date.
        datePublished: story.createdAt,
        image: [image ?? `${baseUrl}/opengraph-image`],
        author: story.isUserCreated
          ? { "@type": "Organization", name: `${SITE_NAME} community`, url: `${baseUrl}/newsStory` }
          : { "@id": `${baseUrl}/#organization` },
        publisher: publisher(baseUrl),
        citation: story.sourceUrls.map((source) => ({
          "@type": "CreativeWork",
          name: source.title,
          url: source.url,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${baseUrl}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Community stories",
            item: `${baseUrl}/newsStory`,
          },
          { "@type": "ListItem", position: 3, name: story.title, item: url },
        ],
      },
    ],
  };
}

/** Share crawlers ignore or block plain-http images, so only https ones are used. */
export function httpsImageUrl(imageUrl: string | null | undefined): string | null {
  const url = imageUrl?.trim();
  return url && /^https:\/\//i.test(url) ? url : null;
}

/** Story text is untrusted: escape `<` so it cannot close the script element. */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
