import { NextRequest, NextResponse } from "next/server";
import { isConfigured } from "@/lib/digilocker";
import { getConnection } from "@/lib/digilocker-session";
import { readSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** GET /api/digilocker/status — is DigiLocker available & connected for the caller? */
export async function GET(req: NextRequest) {
  const sessionId = readSession(req);
  const configured = isConfigured();
  if (!configured || !sessionId) {
    return NextResponse.json({ success: true, configured, connected: false, name: null });
  }
  const conn = await getConnection(sessionId);
  return NextResponse.json({ success: true, configured, connected: conn.connected, name: conn.name });
}
