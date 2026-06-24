import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeApplication } from "@/lib/scheme";
import { getSession, withSessionCookie } from "@/lib/session";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Only the fields serializeApplication reads — avoids dragging every Scheme
// column across the wire. (steps is parsed only for its length → progress total.)
const SCHEME_SUMMARY = { select: { slug: true, title: true, icon: true, category: true, steps: true } } as const;

/** GET /api/applications — list the caller's own saved applications (cookie-scoped). */
export async function GET(req: NextRequest) {
  try {
    const sess = getSession(req);
    const apps = await db.application.findMany({
      where: { sessionId: sess.sessionId },
      include: { scheme: SCHEME_SUMMARY },
      orderBy: { updatedAt: "desc" },
    });
    return withSessionCookie(
      NextResponse.json({
        success: true,
        count: apps.length,
        applications: apps.map(serializeApplication),
      }),
      sess
    );
  } catch (err) {
    console.error("[/api/applications GET] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to load applications" },
      { status: 500 }
    );
  }
}

/** POST /api/applications — upsert a saved application progress row.
 * Body: { sessionId, schemeId, currentStep?, completedSteps?, status?, applicantName? }
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`apps:${ip}`, 120, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const sess = getSession(req);
    const sessionId = sess.sessionId;

    const body = await req.json();
    const schemeId = String(body.schemeId ?? "").trim();
    if (!schemeId) {
      return NextResponse.json(
        { success: false, error: "schemeId is required" },
        { status: 400 }
      );
    }
    // Verify the scheme exists.
    const scheme = await db.scheme.findUnique({ where: { id: schemeId } });
    if (!scheme) {
      return NextResponse.json(
        { success: false, error: "Scheme not found" },
        { status: 404 }
      );
    }

    const currentStep = Number.isFinite(body.currentStep) ? Number(body.currentStep) : 0;
    const completedSteps: number[] = Array.isArray(body.completedSteps)
      ? body.completedSteps.filter((n: unknown) => typeof n === "number")
      : [];
    const status = String(body.status ?? "in_progress");
    const applicantName = body.applicantName ? String(body.applicantName) : null;
    const referenceNumber = body.referenceNumber ? String(body.referenceNumber) : undefined;
    const reminderOptIn = typeof body.reminderOptIn === "boolean" ? body.reminderOptIn : undefined;
    // Validate statusHistory: cap the count and coerce each entry to a known
    // shape so a client can't bloat the row or smuggle unescaped markup.
    const statusHistory = Array.isArray(body.statusHistory)
      ? body.statusHistory
          .slice(0, 50)
          .filter((e: unknown) => !!e && typeof e === "object")
          .map((e: Record<string, unknown>) => ({
            status: String(e.status ?? "").slice(0, 64),
            at: String(e.at ?? "").slice(0, 40),
            ...(e.note ? { note: String(e.note).slice(0, 500) } : {}),
          }))
      : undefined;

    const updateData: Record<string, unknown> = {
      currentStep,
      completedSteps: JSON.stringify(completedSteps),
      status,
      applicantName,
    };
    if (referenceNumber !== undefined) updateData.referenceNumber = referenceNumber;
    if (reminderOptIn !== undefined) updateData.reminderOptIn = reminderOptIn;
    if (statusHistory !== undefined) updateData.statusHistory = JSON.stringify(statusHistory);

    const app = await db.application.upsert({
      where: { sessionId_schemeId: { sessionId, schemeId } },
      create: {
        sessionId,
        schemeId,
        currentStep,
        completedSteps: JSON.stringify(completedSteps),
        status,
        applicantName,
        referenceNumber: referenceNumber ?? null,
        reminderOptIn: reminderOptIn ?? false,
        statusHistory: JSON.stringify(statusHistory ?? []),
      },
      update: updateData,
      include: { scheme: SCHEME_SUMMARY },
    });

    return withSessionCookie(
      NextResponse.json({ success: true, application: serializeApplication(app) }),
      sess
    );
  } catch (err) {
    console.error("[/api/applications POST] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to save application" },
      { status: 500 }
    );
  }
}
