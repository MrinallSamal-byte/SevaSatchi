import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { getSession, withSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * POST /api/event — cookieless analytics event ingestion.
 * Body: { name: string, props?: Record<string,unknown> }
 * The session is taken from the signed cookie; no PII is stored.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`event:${ip}`, 240, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const sess = getSession(req);

    const body = await req.json();
    const name = String(body.name ?? "").trim().slice(0, 64);
    if (!name) {
      return NextResponse.json({ success: false, error: "name required" }, { status: 400 });
    }
    const rawProps = (body.props ?? {}) as Record<string, unknown>;
    // Strip potential PII, and store ONLY primitives — nested objects/arrays
    // from a malicious client could bloat the row unbounded. Cap the key count.
    const safe: Record<string, unknown> = {};
    let kept = 0;
    for (const [k, v] of Object.entries(rawProps)) {
      if (kept >= 20) break;
      if (/email|phone|aadhaar|name|address|otp|password|token/i.test(k)) continue;
      if (typeof v === "string") { safe[k] = v.slice(0, 200); kept++; }
      else if (typeof v === "number" || typeof v === "boolean") { safe[k] = v; kept++; }
    }

    await db.event.create({
      data: {
        name,
        props: JSON.stringify(safe),
        sessionId: sess.sessionId,
      },
    });

    return withSessionCookie(NextResponse.json({ success: true }), sess);
  } catch (err) {
    console.error("[/api/event] error", err);
    return NextResponse.json({ success: false, error: "event failed" }, { status: 500 });
  }
}

/** GET /api/event?days=7 — aggregated funnel counts (caseworker/admin use). */
export async function GET(req: NextRequest) {
  try {
    const days = Math.min(90, Math.max(1, Number(req.nextUrl.searchParams.get("days")) || 7));
    const since = new Date(Date.now() - days * 86400000);
    // Aggregate in the DB instead of scanning every row into memory.
    const grouped = await db.event.groupBy({
      by: ["name"],
      where: { createdAt: { gte: since } },
      _count: { name: true },
    });
    const counts: Record<string, number> = {};
    let total = 0;
    for (const g of grouped) {
      counts[g.name] = g._count.name;
      total += g._count.name;
    }
    return NextResponse.json({ success: true, days, total, counts });
  } catch (err) {
    console.error("[/api/event GET] error", err);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}
