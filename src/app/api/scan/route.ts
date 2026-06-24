import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeScheme } from "@/lib/scheme";
import { runScan, type ScanEvent } from "@/lib/crawler/pipeline";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/scan?q=xxx — Server-Sent Events stream of a live "scan the web now".
 * Emits friendly staged progress + results (verified DB matches first, then
 * live official web results, then link verification).
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ success: false, error: "Query (q) is required" }, { status: 400 });
  }
  const ip = getClientIp(req);
  if (!rateLimit(`scan:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json(
      { success: false, error: "Too many scans. Please wait a moment." },
      { status: 429 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: ScanEvent) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
      try {
        // Inside the try so a DB/serialization failure emits a friendly SSE
        // error event instead of escaping as a raw uncaught 500.
        const rows = await db.scheme.findMany({ take: 500 }); // bound the catalog scan
        const schemes = rows.map(serializeScheme);
        void audit("scan", { ip, detail: { qlen: q.length } });
        for await (const event of runScan(q, schemes)) {
          send(event);
        }
      } catch (err) {
        console.error("[/api/scan] error", err);
        send({ type: "error", en: "The scan could not be completed.", hi: "स्कैन पूरा नहीं हो सका।" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
