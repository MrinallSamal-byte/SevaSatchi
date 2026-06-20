import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeApplication } from "@/lib/scheme";

export const dynamic = "force-dynamic";

/** GET /api/applications?sessionId=xxx — list this session's saved applications. */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "sessionId is required" },
        { status: 400 }
      );
    }
    const apps = await db.application.findMany({
      where: { sessionId },
      include: { scheme: true },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({
      success: true,
      count: apps.length,
      applications: apps.map(serializeApplication),
    });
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
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "").trim();
    const schemeId = String(body.schemeId ?? "").trim();
    if (!sessionId || !schemeId) {
      return NextResponse.json(
        { success: false, error: "sessionId and schemeId are required" },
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
    const statusHistory = Array.isArray(body.statusHistory) ? body.statusHistory : undefined;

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
      include: { scheme: true },
    });

    return NextResponse.json({
      success: true,
      application: serializeApplication(app),
    });
  } catch (err) {
    console.error("[/api/applications POST] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to save application" },
      { status: 500 }
    );
  }
}
