import { NextRequest, NextResponse } from "next/server";
import { runOnce } from "@/lib/crawler/ingest";
import { requireRole } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * POST /api/admin/crawl — trigger one background ingestion cycle.
 * Protected: requires either a valid caseworker/admin token (Authorization:
 * Bearer ...) OR the shared cron token (x-crawl-token: $CRAWL_TOKEN).
 */
export async function POST(req: NextRequest) {
  const cronToken = process.env.CRAWL_TOKEN;
  const headerToken = req.headers.get("x-crawl-token");
  const roleOk = requireRole(req.headers.get("authorization"), ["caseworker", "admin"]);
  const tokenOk = !!cronToken && headerToken === cronToken;

  if (!roleOk && !tokenOk) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    const summary = await runOnce();
    await audit("admin_crawl", { ip, detail: summary });
    return NextResponse.json({ success: true, summary });
  } catch (err) {
    console.error("[/api/admin/crawl] error", err);
    return NextResponse.json({ success: false, error: "Crawl failed" }, { status: 500 });
  }
}
