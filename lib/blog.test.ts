import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getBlogPosts, parseFrontmatter } from "./blog";

const REQUIRED = [
  "title: Title",
  "publishedAt: 2024-01-15",
  "summary: Summary",
];

function parse(lines: string[], body = "Body") {
  return parseFrontmatter(
    ["---", ...lines, "---", "", body].join("\n"),
    "content/posts/example.md",
  );
}

/** Parses the required fields with one of them replaced. */
function parseWith(key: string, line: string) {
  return parse([...REQUIRED.filter((l) => !l.startsWith(`${key}:`)), line]);
}

describe("parseFrontmatter", () => {
  it("joins multi-line summaries", () => {
    const { metadata } = parseWith(
      "summary",
      "summary: What I did to prevent that\n  from happening in the future.",
    );
    expect(metadata.summary).toBe(
      "What I did to prevent that from happening in the future.",
    );
  });

  it("reads tag lists", () => {
    const { metadata } = parse([
      "tags:",
      "  - My edits",
      "  - Music",
      ...REQUIRED,
    ]);
    expect(metadata.tags).toEqual(["My edits", "Music"]);
  });

  it.each([
    ["absent", []],
    ["bare", ["lastUpdatedAt:", "image:", "tags:"]],
    ["quoted", ['lastUpdatedAt: ""', "image: ''", 'tags: ""']],
    ["an empty list", ["tags: []"]],
  ])("treats optional fields that are %s as absent", (_, lines) => {
    expect(parse([...REQUIRED, ...lines]).metadata).toStrictEqual({
      title: "Title",
      publishedAt: "2024-01-15",
      summary: "Summary",
      tags: [],
    });
  });

  it.each([
    ["2024-01-15", "2024-01-15"],
    ['"2024-01-15"', "2024-01-15"],
    ["2018-02-11T00:00:00.000Z", "2018-02-11"],
    ["2024-01-15T23:30:00-05:00", "2024-01-16"],
    ["2024-01-15T23:30:00", "2024-01-15"],
  ])("normalizes the date %s to %s", (input, expected) => {
    const { metadata } = parse([
      "title: Title",
      "summary: Summary",
      `publishedAt: ${input}`,
      `lastUpdatedAt: ${input}`,
    ]);
    expect(metadata.publishedAt).toBe(expected);
    expect(metadata.lastUpdatedAt).toBe(expected);
  });

  it.each([
    "soon",
    "2024-13-01",
    "2024-02-30",
    "01/15/2024",
    "2024-01-15T25:00Z",
  ])("rejects the invalid date %s", (date) => {
    for (const key of ["publishedAt", "lastUpdatedAt"]) {
      expect(() => parseWith(key, `${key}: ${date}`)).toThrow(
        `content/posts/example.md: "${key}" is not a valid date`,
      );
    }
  });

  it.each(["title", "publishedAt", "summary"])(
    "names the file when %s is missing or empty",
    (key) => {
      const message = `content/posts/example.md: "${key}" is required`;
      expect(() =>
        parse(REQUIRED.filter((l) => !l.startsWith(`${key}:`))),
      ).toThrow(message);
      expect(() => parseWith(key, `${key}: ""`)).toThrow(message);
    },
  );

  it("names the file when the YAML is invalid", () => {
    expect(() => parseWith("title", "title: One: two")).toThrow(
      "Invalid frontmatter in content/posts/example.md",
    );
  });

  it("only reads frontmatter at the start of the file", () => {
    expect(() =>
      parseFrontmatter(`Intro\n---\n${REQUIRED.join("\n")}\n---\n`, "late.md"),
    ).toThrow("late.md");
  });

  it("keeps horizontal rules in the content", () => {
    expect(parse(REQUIRED, "One\n\n---\n\nTwo").content).toBe(
      "One\n\n---\n\nTwo",
    );
  });
});

describe("getBlogPosts", () => {
  const files = fs.readdirSync(path.join(process.cwd(), "content/posts"));
  const posts = getBlogPosts();

  it("parses every post in content/posts", () => {
    expect(files.length).toBeGreaterThan(0);
    expect(
      posts.map((p) => `${p.slug}${p.fileMetadata.extension}`).sort(),
    ).toEqual(files.sort());
  });

  it.each(posts)("reads clean metadata from $slug", ({ metadata, content }) => {
    const { title, summary, publishedAt, lastUpdatedAt, image, tags, ...rest } =
      metadata;
    expect(rest).toEqual({});
    expect(title && summary && content).toBeTruthy();
    expect(publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(lastUpdatedAt ?? publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(image).not.toBe("");
    expect(Array.isArray(tags)).toBe(true);
  });
});
