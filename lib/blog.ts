import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

/**
 * Represents the metadata for a blog post.
 */
export type PostMetadata = {
  title: string;
  /** UTC date, formatted as YYYY-MM-DD. */
  publishedAt: string;
  /** UTC date, formatted as YYYY-MM-DD. */
  lastUpdatedAt?: string;
  summary: string;
  image?: string;
  tags: string[];
};

/**
 * Represents file-level metadata for a blog post.
 */
type FileMetadata = {
  filePath: string;
  extension: string;
};

/**
 * Represents a blog post read from disk.
 */
export type BlogPost = {
  metadata: PostMetadata;
  slug: string;
  content: string;
  fileMetadata: FileMetadata;
};

const FRONTMATTER_REGEX =
  /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

const DATE_REGEX =
  /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/;

/**
 * Reads an optional text field from parsed frontmatter.
 * @param data - The parsed frontmatter
 * @param key - The field to read
 * @returns The trimmed text, or undefined when the field is absent or empty
 */
function readText(
  data: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = data[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new Error(`"${key}" must be text (try wrapping it in quotes)`);
  }
  return value.trim() || undefined;
}

/**
 * Reads a required text field from parsed frontmatter.
 * @param data - The parsed frontmatter
 * @param key - The field to read
 * @returns The trimmed text
 */
function readRequiredText(data: Record<string, unknown>, key: string): string {
  const value = readText(data, key);
  if (value === undefined) {
    throw new Error(`"${key}" is required`);
  }
  return value;
}

/**
 * Reads the list of tags from parsed frontmatter.
 * @param data - The parsed frontmatter
 * @returns The non-empty tags, or an empty array when there are none
 */
function readTags(data: Record<string, unknown>): string[] {
  const tags = data.tags;
  if (tags === undefined || tags === null || tags === "") {
    return [];
  }
  if (
    !Array.isArray(tags) ||
    !tags.every((tag) => tag === null || typeof tag === "string")
  ) {
    throw new Error('"tags" must be a list of text values');
  }
  return tags.map((tag) => tag?.trim()).filter(Boolean);
}

/**
 * Normalizes a frontmatter date to its UTC calendar date.
 * @param value - A YYYY-MM-DD date or an ISO timestamp (UTC if it has no offset)
 * @param key - The field the date came from, for error messages
 * @returns The date formatted as YYYY-MM-DD
 */
function normalizeDate(value: string, key: string): string {
  const [, day, time = "00:00", offset = "Z"] = DATE_REGEX.exec(value) ?? [];
  // Date rolls days like February 30 over to the next month, so check that the
  // day survives a round trip before applying the time and offset.
  const midnight = new Date(`${day}T00:00Z`);
  const date = new Date(`${day}T${time}${offset}`);
  if (
    Number.isNaN(midnight.getTime()) ||
    Number.isNaN(date.getTime()) ||
    midnight.toISOString().slice(0, 10) !== day
  ) {
    throw new Error(`"${key}" is not a valid date: ${value}`);
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Parses YAML frontmatter from markdown content.
 * @param fileContent - The raw file content including frontmatter
 * @param filePath - The path of the file, for error messages
 * @returns An object containing parsed metadata and content
 */
export function parseFrontmatter(
  fileContent: string,
  filePath: string,
): {
  metadata: PostMetadata;
  content: string;
} {
  try {
    const match = FRONTMATTER_REGEX.exec(fileContent);
    if (!match) {
      throw new Error("the file must start with a frontmatter block");
    }

    const data: unknown = parseYaml(match[1]);
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new Error("the frontmatter must contain key: value pairs");
    }

    const fields = data as Record<string, unknown>;
    const lastUpdatedAt = readText(fields, "lastUpdatedAt");
    const image = readText(fields, "image");

    return {
      metadata: {
        title: readRequiredText(fields, "title"),
        publishedAt: normalizeDate(
          readRequiredText(fields, "publishedAt"),
          "publishedAt",
        ),
        ...(lastUpdatedAt && {
          lastUpdatedAt: normalizeDate(lastUpdatedAt, "lastUpdatedAt"),
        }),
        summary: readRequiredText(fields, "summary"),
        ...(image && { image }),
        tags: readTags(fields),
      },
      content: fileContent.slice(match[0].length).trim(),
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid frontmatter in ${filePath}: ${reason}`, {
      cause: error,
    });
  }
}

/**
 * Gets all MDX and MD files in a directory.
 * @param dir - The directory path to search
 * @returns Array of MDX/MD filenames
 */
function getMDXFiles(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter(
      (file) => path.extname(file) === ".mdx" || path.extname(file) === ".md",
    );
}

/**
 * Reads and parses an MDX file.
 * @param filePath - The path to the MDX file
 * @returns An object containing parsed metadata and content
 */
function readMDXFile(filePath: string): {
  metadata: PostMetadata;
  content: string;
} {
  const rawContent = fs.readFileSync(filePath, "utf-8");
  return parseFrontmatter(rawContent, filePath);
}

/**
 * Gets all MDX blog posts from a directory with their metadata and slugs.
 * @param dir - The directory path containing MDX files
 * @returns Array of blog post objects with metadata, slug, content, and fileMetadata
 */
function getMDXData(dir: string): BlogPost[] {
  const mdxFiles = getMDXFiles(dir);
  return mdxFiles.map((file) => {
    const fullPath = path.join(dir, file);
    const { metadata, content } = readMDXFile(fullPath);
    const slug = path.basename(file, path.extname(file));
    const extension = path.extname(file);

    return {
      metadata,
      slug,
      content,
      fileMetadata: {
        filePath: fullPath,
        extension,
      },
    };
  });
}

/**
 * Gets every blog post in content/posts, in no particular order.
 * @returns Array of blog post objects
 */
export function getBlogPosts(): BlogPost[] {
  return getMDXData(path.join(process.cwd(), "content", "posts"));
}

/**
 * Formats a date string into a human-readable format.
 * @param date - The date string (YYYY-MM-DD or ISO format)
 * @param includeRelative - Whether to include relative time (default: false)
 * @returns Formatted date string, optionally with relative time
 */
export function formatDate(date: string, includeRelative = false): string {
  const currentDate = new Date();
  if (!date.includes("T")) {
    date = `${date}T00:00:00`;
  }
  const targetDate = new Date(date);

  const yearsAgo = currentDate.getFullYear() - targetDate.getFullYear();
  const monthsAgo = currentDate.getMonth() - targetDate.getMonth();
  const daysAgo = currentDate.getDate() - targetDate.getDate();

  let formattedDate = "";

  if (yearsAgo > 0) {
    formattedDate = `${yearsAgo}y ago`;
  } else if (monthsAgo > 0) {
    formattedDate = `${monthsAgo}mo ago`;
  } else if (daysAgo > 0) {
    formattedDate = `${daysAgo}d ago`;
  } else {
    formattedDate = "Today";
  }

  const fullDate = targetDate.toLocaleString("en-us", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  if (!includeRelative) {
    return fullDate;
  }

  return `${fullDate} (${formattedDate})`;
}
