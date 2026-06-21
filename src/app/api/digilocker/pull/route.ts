import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { pullDocument } from "@/lib/digilocker";
import { getAccessToken } from "@/lib/digilocker-session";
import { encryptString } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/digilocker/pull
 * Body: { sessionId, uri, name, docType?, schemeId? }
 * Pulls one issued document from DigiLocker and stores it in the vault,
 * encrypted at rest — no photographing needed.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`dl-pull:${ip}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: "Too many imports. Please wait." }, { status: 429 });
    }
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "").trim();
    const uri = String(body.uri ?? "").trim();
    const name = String(body.name ?? "Document").trim();
    const docType = String(body.docType ?? "digilocker").trim();
    const schemeId = body.schemeId ? String(body.schemeId) : null;
    if (!sessionId || !uri) {
      return NextResponse.json({ success: false, error: "sessionId and uri required" }, { status: 400 });
    }

    const token = await getAccessToken(sessionId);
    if (!token) {
      return NextResponse.json(
        { success: false, error: "DigiLocker not connected. Please connect first." },
        { status: 401 }
      );
    }

    const { dataUrl } = await pullDocument(token, uri);

    const doc = await db.document.create({
      data: {
        sessionId,
        schemeId,
        docType,
        label: name,
        // Encrypted at rest, like vault uploads. Marked verified — it is an
        // official DigiLocker-issued document.
        dataUrl: encryptString(dataUrl),
        verifyStatus: "verified",
        verifyNote: "Imported from DigiLocker (official issued document).",
        verifiedAt: new Date(),
      },
      select: { id: true, docType: true, label: true, verifyStatus: true, createdAt: true },
    });
    await audit("digilocker_pull", { ip, sessionId, detail: { docType } });

    return NextResponse.json({ success: true, document: doc });
  } catch (err) {
    console.error("[/api/digilocker/pull] error", err);
    return NextResponse.json({ success: false, error: "Could not import the document." }, { status: 502 });
  }
}
