import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeApplication } from "@/lib/scheme";

export const dynamic = "force-dynamic";

const CASEWORKER_PASSCODE = process.env.CASEWORKER_PASSCODE ?? "seva2026";

/**
 * GET /api/caseworker?passcode=xxx
 * Returns ALL applications across all sessions (for caseworkers/NGOs).
 * In prod, replace the passcode with proper NextAuth role-gated auth.
 */
export async function GET(req: NextRequest) {
  try {
    const passcode = req.nextUrl.searchParams.get("passcode")?.trim();
    if (passcode !== CASEWORKER_PASSCODE) {
      return NextResponse.json(
        { success: false, error: "Unauthorised. Invalid passcode." },
        { status: 401 }
      );
    }
    const apps = await db.application.findMany({
      include: { scheme: true },
      orderBy: { updatedAt: "desc" },
      take: 500,
    });
    return NextResponse.json({
      success: true,
      count: apps.length,
      applications: apps.map(serializeApplication),
    });
  } catch (err) {
    console.error("[/api/caseworker GET] error", err);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}
