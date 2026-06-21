import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/feedback — grievance / "report outdated scheme" / suggestion.
 * Body: { sessionId?, kind?, schemeId?, message, contact? }
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`feedback:${ip}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: "Too many submissions. Please wait." }, { status: 429 });
    }
    const body = await req.json();
    const message = String(body.message ?? "").trim();
    if (message.length < 3) {
      return NextResponse.json({ success: false, error: "Please enter a message." }, { status: 400 });
    }
    const allowed = ["general", "outdated_scheme", "bug", "suggestion"];
    const kind = allowed.includes(body.kind) ? body.kind : "general";

    const fb = await db.feedback.create({
      data: {
        sessionId: body.sessionId ? String(body.sessionId) : null,
        kind,
        schemeId: body.schemeId ? String(body.schemeId) : null,
        message: message.slice(0, 2000),
        contact: body.contact ? String(body.contact).slice(0, 120) : null,
      },
      select: { id: true, kind: true, createdAt: true },
    });
    await audit("feedback", { ip, detail: { kind } });
    return NextResponse.json({ success: true, feedback: fb });
  } catch (err) {
    console.error("[/api/feedback] error", err);
    return NextResponse.json({ success: false, error: "Could not submit feedback" }, { status: 500 });
  }
}
