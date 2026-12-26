import { describe, expect, it } from "vitest";
import {
  absolutizeImages,
  toApiPost,
  toApiPostList,
  toApiPostSummary,
} from "./api";
import type { BlogPost, PostMetadata } from "./blog";

const SITE = "https://omar.louiswhite.me";

function createPost(
  slug: string,
  metadata: Partial<PostMetadata> = {},
  post: Partial<BlogPost> = {},
): BlogPost {
  return {
    slug,
    content: "Body",
    metadata: {
      title: "Title",
      summary: "Summary",
      publishedAt: "2024-01-15",
      tags: [],
      ...metadata,
    },
    fileMetadata: { filePath: `/posts/${slug}.md`, extension: ".md" },
    ...post,
  };
}

describe("absolutizeImages", () => {
  it.each([
    ["an image", "![Alt](/a.png)", `![Alt](${SITE}/a.png)`],
    ["a title", '![Alt](/a.png "Hi")', `![Alt](${SITE}/a.png "Hi")`],
    ["brackets in alt text", "![A [b] c](/a.png)", `![A [b] c](${SITE}/a.png)`],
    ["an angle-bracket path", "![](</a b.png>)", `![](<${SITE}/a b.png>)`],
    ["a linked image", "[![A](/a.png)](/b)", `[![A](${SITE}/a.png)](/b)`],
    ["wrapped alt text", "![one\ntwo](/a.png)", `![one\ntwo](${SITE}/a.png)`],
    [
      "several images on a line",
      "![](/a.png) ![](/b.png)",
      `![](${SITE}/a.png) ![](${SITE}/b.png)`,
    ],
    [
      "an image after a closed fence",
      "```\n![](/a.png)\n```\n![](/b.png)",
      `\`\`\`\n![](/a.png)\n\`\`\`\n![](${SITE}/b.png)`,
    ],
    [
      "an image between stray backticks",
      "a ` b\n\n![](/a.png)\n\nc ` d",
      `a \` b\n\n![](${SITE}/a.png)\n\nc \` d`,
    ],
  ])("rewrites %s", (_, input, expected) => {
    expect(absolutizeImages(input)).toBe(expected);
  });

  it.each([
    ["absolute URLs", "![](https://example.com/a.png)"],
    ["protocol-relative URLs", "![](//example.com/a.png)"],
    ["plain links", "[text](/about)"],
    ["backtick fences", "```md\n![](/a.png)\n```"],
    ["tilde fences", "~~~\n![](/a.png)\n~~~"],
    ["fences in list items", "1. Step\n\n   ```\n   ![](/a.png)\n   ```"],
    ["shorter fences inside a fence", "````\n```\n![](/a.png)\n```\n````"],
    ["unclosed fences", "```\n![](/a.png)"],
    ["inline code", "Use `![](/a.png)` here"],
    ["CRLF line endings in a fence", "```\r\n![](/a.png)\r\n```\r\n"],
  ])("leaves %s alone", (_, input) => {
    expect(absolutizeImages(input)).toBe(input);
  });
});

describe("toApiPostSummary", () => {
  it("omits empty optional fields", () => {
    expect(toApiPostSummary(createPost("a"))).toStrictEqual({
      slug: "a",
      url: `${SITE}/blog/a`,
      title: "Title",
      summary: "Summary",
      publishedAt: "2024-01-15",
      tags: [],
    });
  });

  it.each([
    ["/media/a.png", `${SITE}/media/a.png`],
    ["https://example.com/a.png", "https://example.com/a.png"],
    ["//example.com/a.png", "//example.com/a.png"],
  ])("returns the image %s as %s", (image, expected) => {
    expect(toApiPostSummary(createPost("a", { image })).image).toBe(expected);
  });
});

describe("toApiPostList", () => {
  it("sorts posts newest first without changing the input", () => {
    const posts = [
      createPost("middle", { publishedAt: "2023-12-10" }),
      createPost("oldest", { publishedAt: "2018-02-11" }),
      createPost("newest", { publishedAt: "2026-03-22" }),
    ];
    expect(toApiPostList(posts).map((p) => p.slug)).toEqual([
      "newest",
      "middle",
      "oldest",
    ]);
    expect(posts[0].slug).toBe("middle");
  });
});

describe("toApiPost", () => {
  it("returns one flat object with rewritten content", () => {
    const post = createPost(
      "a",
      { lastUpdatedAt: "2024-02-01", tags: ["Music"] },
      { content: "![](/a.png)" },
    );
    expect(toApiPost(post)).toStrictEqual({
      slug: "a",
      url: `${SITE}/blog/a`,
      title: "Title",
      summary: "Summary",
      publishedAt: "2024-01-15",
      lastUpdatedAt: "2024-02-01",
      tags: ["Music"],
      format: "md",
      content: `![](${SITE}/a.png)`,
    });
  });

  it("takes the format from the file extension", () => {
    const fileMetadata = { filePath: "/posts/a.mdx", extension: ".mdx" };
    expect(toApiPost(createPost("a", {}, { fileMetadata })).format).toBe("mdx");
  });
});
