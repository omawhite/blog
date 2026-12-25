This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Editing posts with Decap CMS

[Decap CMS](https://decapcms.org) runs at `/admin` and edits `content/posts` through GitHub. The page is `public/admin/index.html` and its settings are in `public/admin/config.yml`.

Saving a draft opens a pull request with a Netlify deploy preview. Publishing squash-merges that pull request into `main`.

### Turning on GitHub login (once)

1. [Register a GitHub OAuth app](https://github.com/settings/applications/new) with the callback URL `https://api.netlify.com/auth/done`, then generate a client secret.
2. In Netlify, open the site's **Project configuration > Security > OAuth**, select **Install Provider**, choose GitHub, and enter the client ID and secret.

Anyone can open `/admin`, but only GitHub users with push access to this repo can edit.

### Editing locally

Run `npx decap-server` and `pnpm dev`, then open [http://localhost:3000/admin](http://localhost:3000/admin). Changes are written straight to your working tree, with no login or pull request.

### Upgrading Decap

Dependabot doesn't track this version. In `public/admin/index.html`, change the version in the script URL and replace the `integrity` hash with the output of:

```bash
curl -s https://unpkg.com/decap-cms@VERSION/dist/decap-cms.js | openssl dgst -sha384 -binary | base64
```
