import { NextResponse } from "next/server";
import { toApiPostList } from "@/lib/api";
import { getBlogPosts } from "@/lib/blog";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(toApiPostList(getBlogPosts()));
}
