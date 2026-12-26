This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Content API

Every post is available as JSON, so other frontends can list and render them. The API is public and read-only, and it can be called at build time or from a browser on any origin.

| Endpoint                | Returns                                                  |
| ----------------------- | -------------------------------------------------------- |
| `GET /api/posts`        | An array of post metadata, newest first                  |
| `GET /api/posts/<slug>` | One post: the same metadata, plus `format` and `content` |

`GET https://omar.louiswhite.me/api/posts/how-i-ended-up-a-software-engineer` returns:

```json
{
  "slug": "how-i-ended-up-a-software-engineer",
  "url": "https://omar.louiswhite.me/blog/how-i-ended-up-a-software-engineer",
  "title": "How I Ended Up A Software Engineer",
  "summary": "A story about my journey to becoming a software engineer.",
  "publishedAt": "2018-02-11",
  "lastUpdatedAt": "2025-08-07",
  "tags": ["My edits"],
  "format": "md",
  "content": "The other day I was cleaning out my inbox..."
}
```

- Dates are `YYYY-MM-DD`.
- `lastUpdatedAt` and `image` are left out when a post doesn't have them. `tags` is always an array.
- `content` is raw markdown without the frontmatter, for you to parse and render. Image URLs are absolute.
- An unknown slug returns a 404 with `{ "error": "Post not found" }`.

```js
const api = "https://omar.louiswhite.me/api/posts";

const posts = await fetch(api).then((res) => res.json());
const post = await fetch(`${api}/${posts[0].slug}`).then((res) => res.json());

console.log(post.title, post.content);
```

Keep posts as plain `.md` files. MDX components won't work in frontends that don't use React.
