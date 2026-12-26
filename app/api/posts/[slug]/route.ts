import { NextResponse } from "next/server";
import { toApiPost } from "@/lib/api";
import { getBlogPosts } from "@/lib/blog";

export const dynamic = "force-static";

export function generateStaticParams() {
  return getBlogPosts().map(({ slug }) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const post = getBlogPosts().find((p) => p.slug === slug);

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json(toApiPost(post));
}
