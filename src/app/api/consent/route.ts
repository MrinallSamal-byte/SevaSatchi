import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { getSession, withSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * POST /api/consent — record a DPDP consent grant (versioned) for the caller's
 * session. Body: { purpose, version?, isMinor?, guardianConsent? }
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`consent:${ip}`, 60, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const sess = getSession(req);

    const body = await req.json();
    const purpose = String(body.purpose ?? "discovery").trim();
    const consent = await db.consent.create({
      data: {
        sessionId: sess.sessionId,
        purpose,
        version: String(body.version ?? "1.0"),
        granted: body.granted !== false,
        isMinor: Boolean(body.isMinor),
        guardianConsent: Boolean(body.guardianConsent),
      },
      select: { id: true, purpose: true, version: true, createdAt: true },
    });
    return withSessionCookie(NextResponse.json({ success: true, consent }), sess);
  } catch (err) {
    console.error("[/api/consent] error", err);
    return NextResponse.json({ success: false, error: "Could not record consent" }, { status: 500 });
  }
}
