import { NextRequest, NextResponse } from "next/server";
import { isConfigured } from "@/lib/digilocker";
import { getConnection } from "@/lib/digilocker-session";

export const dynamic = "force-dynamic";

/** GET /api/digilocker/status?sessionId=xxx — is DigiLocker available & connected? */
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
  const configured = isConfigured();
  if (!configured || !sessionId) {
    return NextResponse.json({ success: true, configured, connected: false, name: null });
  }
  const conn = await getConnection(sessionId);
  return NextResponse.json({ success: true, configured, connected: conn.connected, name: conn.name });
}
