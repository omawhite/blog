import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {

  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  images: {
    unoptimized: true,
  },
  // The content API is public and read-only, so any site may fetch it.
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};

const withMDX = createMDX({
  //Allow both .md and .mdx files to be treated as pages/components
  extension: /\.(md|mdx)$/,
  // Add markdown plugins here, as desired
  options: {
    // Because i'm using turbopack plugins must be specified as strings see: https://nextjs.org/docs/app/guides/mdx#using-plugins-with-turbopack
    remarkPlugins: ["remark-frontmatter", "remark-mdx-frontmatter"],
    rehypePlugins: [],
  },
});

export default withMDX(nextConfig);
