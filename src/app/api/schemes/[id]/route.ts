import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeScheme } from "@/lib/scheme";

export const dynamic = "force-dynamic";

/** GET /api/schemes/[id] — single scheme with parsed JSON. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const scheme = await db.scheme.findUnique({ where: { id } });
    if (!scheme) {
      return NextResponse.json(
        { success: false, error: "Scheme not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, scheme: serializeScheme(scheme) });
  } catch (err) {
    console.error("[/api/schemes/[id]] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to load scheme" },
      { status: 500 }
    );
  }
}
