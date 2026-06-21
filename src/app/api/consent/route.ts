import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * POST /api/consent — record a DPDP consent grant (versioned).
 * Body: { sessionId, purpose, version?, isMinor?, guardianConsent? }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "").trim();
    const purpose = String(body.purpose ?? "discovery").trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const consent = await db.consent.create({
      data: {
        sessionId,
        purpose,
        version: String(body.version ?? "1.0"),
        granted: body.granted !== false,
        isMinor: Boolean(body.isMinor),
        guardianConsent: Boolean(body.guardianConsent),
      },
      select: { id: true, purpose: true, version: true, createdAt: true },
    });
    return NextResponse.json({ success: true, consent });
  } catch (err) {
    console.error("[/api/consent] error", err);
    return NextResponse.json({ success: false, error: "Could not record consent" }, { status: 500 });
  }
}
