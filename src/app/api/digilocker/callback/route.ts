import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { exchangeCode, verifyState } from "@/lib/digilocker";
import { encryptString } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * GET /api/digilocker/callback?code=...&state=...
 * DigiLocker redirects here after consent. We verify the signed state, exchange
 * the code for tokens, store them encrypted against the session, and return the
 * citizen to the document vault.
 */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const sessionId = verifyState(state);

  if (!code || !sessionId) {
    return NextResponse.redirect(`${origin}/?digilocker=error#document-vault`);
  }

  try {
    const token = await exchangeCode(code);
    const expiresAt = new Date(Date.now() + (token.expires_in ?? 3600) * 1000);

    await db.digiLockerToken.deleteMany({ where: { sessionId } });
    await db.digiLockerToken.create({
      data: {
        sessionId,
        accessToken: encryptString(token.access_token),
        refreshToken: token.refresh_token ? encryptString(token.refresh_token) : null,
        expiresAt,
        digilockerId: token.digilockerid ?? null,
        name: token.name ?? null,
      },
    });
    await audit("digilocker_connect", { sessionId });
    return NextResponse.redirect(`${origin}/?digilocker=connected#document-vault`);
  } catch (err) {
    console.error("[/api/digilocker/callback] error", err);
    return NextResponse.redirect(`${origin}/?digilocker=error#document-vault`);
  }
}
