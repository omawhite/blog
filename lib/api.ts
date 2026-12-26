import { baseUrl } from "@/app/sitemap";
import type { BlogPost } from "@/lib/blog";

/**
 * Post metadata as returned by `GET /api/posts`.
 */
export type ApiPostSummary = {
  slug: string;
  /** Canonical URL of the post on this site. */
  url: string;
  title: string;
  summary: string;
  /** YYYY-MM-DD */
  publishedAt: string;
  /** YYYY-MM-DD, omitted when the post has not been updated. */
  lastUpdatedAt?: string;
  tags: string[];
  /** Absolute URL, omitted when the post has no image. */
  image?: string;
};

/**
 * A full post as returned by `GET /api/posts/[slug]`.
 */
export type ApiPost = ApiPostSummary & {
  format: "md" | "mdx";
  /** Raw markdown without frontmatter. Image URLs are absolute. */
  content: string;
};

// Opening or closing line of a fenced code block, which may sit inside a quote
// or list item. Backtick fences can't have backticks in their info string.
const FENCE_REGEX =
  /^[ \t]*(?:(?:>|[-*+]|\d+[.)])[ \t]+)*(`{3,}(?!.*`)|~{3,})(.*)$/;

// Matches either an inline code span (group 1), which is left alone, or the part
// of an image before a root-relative path: `![alt](`.
const CODE_SPAN_OR_IMAGE_REGEX =
  /(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\r?\n)[\s\S])*?(?<!`)\1(?!`)|(?<!\\)!\[(?:\\.|[^\\[\]]|\[[^[\]]*\])*\]\(\s*<?(?=\/(?!\/))/g;

/**
 * Makes a root-relative path absolute. Other URLs are returned unchanged.
 * @param url - The URL or path to convert
 * @returns The absolute URL
 */
function toAbsoluteUrl(url: string): string {
  return /^\/(?!\/)/.test(url) ? `${baseUrl}${url}` : url;
}

/**
 * Makes root-relative image paths in markdown absolute, skipping code.
 * @param markdown - The markdown to rewrite
 * @returns The markdown with absolute image URLs
 */
export function absolutizeImages(markdown: string): string {
  const output: string[] = [];
  let prose: string[] = [];
  let openFence: string | undefined;

  const flushProse = () => {
    if (prose.length > 0) {
      output.push(
        prose
          .join("\n")
          .replace(CODE_SPAN_OR_IMAGE_REGEX, (match, codeSpan) =>
            codeSpan ? match : `${match}${baseUrl}`,
          ),
      );
      prose = [];
    }
  };

  for (const line of markdown.split("\n")) {
    const [, fence, info] = FENCE_REGEX.exec(line.trimEnd()) ?? [];

    if (openFence) {
      output.push(line);
      if (fence?.startsWith(openFence) && !info) {
        openFence = undefined;
      }
    } else if (fence) {
      flushProse();
      output.push(line);
      openFence = fence;
    } else {
      prose.push(line);
    }
  }
  flushProse();

  return output.join("\n");
}

/**
 * Converts a blog post to the metadata returned by the API.
 * @param post - The blog post to convert
 * @returns The post's API metadata
 */
export function toApiPostSummary({ slug, metadata }: BlogPost): ApiPostSummary {
  const { title, summary, publishedAt, lastUpdatedAt, tags, image } = metadata;

  return {
    slug,
    url: `${baseUrl}/blog/${slug}`,
    title,
    summary,
    publishedAt,
    ...(lastUpdatedAt && { lastUpdatedAt }),
    tags,
    ...(image && { image: toAbsoluteUrl(image) }),
  };
}

/**
 * Converts blog posts to the list returned by the API.
 * @param posts - The blog posts to convert
 * @returns The API metadata of every post, newest first
 */
export function toApiPostList(posts: BlogPost[]): ApiPostSummary[] {
  return posts
    .map(toApiPostSummary)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/**
 * Converts a blog post to the full post returned by the API.
 * @param post - The blog post to convert
 * @returns The post's API metadata, format and content
 */
export function toApiPost(post: BlogPost): ApiPost {
  return {
    ...toApiPostSummary(post),
    format: post.fileMetadata.extension === ".mdx" ? "mdx" : "md",
    content: absolutizeImages(post.content),
  };
}
