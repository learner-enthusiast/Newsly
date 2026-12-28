import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pageMetadata, toMetaDescription } from "@/lib/seo/metadata";
import {
  serializeJsonLd,
  storyStructuredData,
} from "@/lib/seo/structuredData";

const story = {
  id: "7f1f7d53-6f4e-4a57-9d35-0a4d2f7f8b11",
  title: "</script><script>alert(1)</script>",
  category: "Markets",
  createdAt: "2026-12-01T00:00:00.000Z",
  imageUrl: "http://insecure.example/a.jpg",
  isUserCreated: false,
  sourceUrls: [],
};

describe("toMetaDescription", () => {
  it("strips markdown and keeps short text whole", () => {
    assert.equal(toMetaDescription("**RBI** [cuts](https://x.in) <b>rates</b>, 3 < 4"), "RBI cuts rates, 3 < 4");
  });

  it("cuts long text at a word boundary within the limit", () => {
    const result = toMetaDescription("markets rallied ".repeat(30));
    assert.ok(result.length <= 160);
    assert.match(result, /(markets|rallied)…$/);
  });
});

describe("pageMetadata", () => {
  it("sets canonical and suffixes share titles, keeping $ patterns literal", () => {
    const meta = pageMetadata({ title: "Oil at $& a barrel", description: "d", path: "/x" });
    assert.equal(meta.alternates?.canonical, "/x");
    assert.equal(meta.openGraph?.title, "Oil at $& a barrel — Newsly");
  });
});

describe("story structured data", () => {
  it("cannot break out of the script element", () => {
    const html = serializeJsonLd(storyStructuredData("https://n.example", story, "d"));
    assert.ok(!html.includes("<"));
    assert.equal(JSON.parse(html)["@graph"][0].headline, story.title);
  });

  it("falls back to the site image when the story image is not https", () => {
    const data = storyStructuredData("https://n.example", story, "d");
    const [article] = data["@graph"] as Array<{ image: string[] }>;
    assert.deepEqual(article!.image, ["https://n.example/opengraph-image"]);
  });
});
