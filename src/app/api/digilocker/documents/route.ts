import { NextRequest, NextResponse } from "next/server";
import { listIssuedDocuments } from "@/lib/digilocker";
import { getAccessToken } from "@/lib/digilocker-session";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET /api/digilocker/documents?sessionId=xxx — list the user's issued documents. */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`dl-list:${ip}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: "Too many requests." }, { status: 429 });
    }
    const token = await getAccessToken(sessionId);
    if (!token) {
      return NextResponse.json(
        { success: false, error: "DigiLocker not connected. Please connect first." },
        { status: 401 }
      );
    }
    const documents = await listIssuedDocuments(token);
    return NextResponse.json({ success: true, count: documents.length, documents });
  } catch (err) {
    console.error("[/api/digilocker/documents] error", err);
    return NextResponse.json({ success: false, error: "Could not load DigiLocker documents." }, { status: 502 });
  }
}
