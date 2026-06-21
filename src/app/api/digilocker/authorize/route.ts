import { NextRequest, NextResponse } from "next/server";
import { isConfigured, getAuthorizeUrl, signState } from "@/lib/digilocker";

export const dynamic = "force-dynamic";

/**
 * GET /api/digilocker/authorize?sessionId=xxx
 * Starts the DigiLocker OAuth flow by redirecting the citizen to DigiLocker.
 * The session id is carried in a signed `state` so the callback can link the
 * returned tokens to this device.
 */
export async function GET(req: NextRequest) {
  if (!isConfigured()) {
    return NextResponse.json(
      { success: false, error: "DigiLocker is not configured on this server." },
      { status: 503 }
    );
  }
  const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
  if (!sessionId) {
    return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
  }
  return NextResponse.redirect(getAuthorizeUrl(signState(sessionId)));
}
