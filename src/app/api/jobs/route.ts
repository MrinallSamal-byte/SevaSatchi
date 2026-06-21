import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeJob } from "@/lib/jobs";

export const dynamic = "force-dynamic";

/**
 * GET /api/jobs?q=&location=&open=1
 * Lists employment opportunities. By default only currently-open roles are
 * returned (expired/closed listings are hidden), mirroring the original's
 * "show only what you can apply for right now" behaviour.
 */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase();
    const location = req.nextUrl.searchParams.get("location")?.trim().toLowerCase();
    const openOnly = req.nextUrl.searchParams.get("open") !== "0";

    const now = new Date();
    const rows = await db.job.findMany({ orderBy: { extractedAt: "desc" }, take: 100 });

    let jobs = rows.map(serializeJob);
    if (openOnly) {
      jobs = jobs.filter(
        (j) => j.openStatus !== "closed" && (!j.endDate || new Date(j.endDate) >= now)
      );
    }
    if (location) {
      jobs = jobs.filter((j) => (j.location ?? "").toLowerCase().includes(location));
    }
    if (q) {
      jobs = jobs.filter((j) =>
        [j.title, j.employer ?? "", j.eligibility ?? "", j.audience ?? "", j.tags.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    return NextResponse.json({ success: true, count: jobs.length, jobs });
  } catch (err) {
    console.error("[/api/jobs] error", err);
    return NextResponse.json({ success: false, error: "Could not load jobs" }, { status: 500 });
  }
}
