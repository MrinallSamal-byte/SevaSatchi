import { NextRequest, NextResponse } from "next/server";
import { webSearch } from "@/lib/websearch";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET /api/search?q=xxx — live web search for the latest schemes / news,
 * official .gov.in / .nic.in sources first. */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim();
    if (!q) {
      return NextResponse.json({ success: false, error: "Query (q) is required" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`search:${ip}`, 40, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many searches. Please wait a moment." },
        { status: 429 }
      );
    }
    const num = Math.min(10, Math.max(3, Number(req.nextUrl.searchParams.get("num")) || 8));
    const results = await webSearch(q, num);
    return NextResponse.json({ success: true, query: q, count: results.length, results });
  } catch (err) {
    console.error("[/api/search] error", err);
    return NextResponse.json(
      { success: false, error: "Search unavailable right now" },
      { status: 500 }
    );
  }
}
