import { NextRequest, NextResponse } from "next/server";
import { sweepLinkHealth } from "@/lib/link-health";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/jobs/check-links — re-check every scheme portal link and record its
 * health (Scheme.applyLinkHealth). Run by the in-process daily scheduler
 * (src/instrumentation.ts), an external cron, or manually.
 *
 * Production requires `Authorization: Bearer ${CRON_SECRET}`; dev is open so the
 * sweep can be triggered locally for testing.
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      return NextResponse.json({ success: false, error: "CRON_SECRET not configured" }, { status: 503 });
    }
    if (req.headers.get("authorization") !== `Bearer ${secret}`) {
      return NextResponse.json({ success: false, error: "Unauthorised" }, { status: 401 });
    }
  }
  try {
    const summary = await sweepLinkHealth();
    return NextResponse.json({ success: true, ...summary });
  } catch (err) {
    console.error("[/api/jobs/check-links] error", err);
    return NextResponse.json({ success: false, error: "Failed" }, { status: 500 });
  }
}
