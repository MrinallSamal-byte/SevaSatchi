import { NextRequest, NextResponse } from "next/server";
import { webSearch } from "@/lib/websearch";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/news — latest official scheme/scholarship updates (live web). */
export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`news:${ip}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: "Too many requests." }, { status: 429 });
    }
    const results = await webSearch("latest new government scheme scholarship update notification", 6);
    return NextResponse.json({ success: true, count: results.length, results });
  } catch (err) {
    console.error("[/api/news] error", err);
    // Degrade quietly — the news strip simply hides when this is unavailable.
    return NextResponse.json({ success: true, count: 0, results: [] });
  }
}
