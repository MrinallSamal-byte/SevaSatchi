import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/tts — convert text to speech for low-literacy read-aloud.
 * Body: { text: string, speed?: number }
 * Returns audio/wav bytes.
 * Text is capped at 1024 chars (API limit) — longer text is truncated gracefully.
 */
export async function POST(req: NextRequest) {
  try {
    // Rate limit: 30 TTS generations/hour per IP (audio is expensive).
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
    if (!rateLimit(`tts:${ip}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many audio requests. Please wait a little." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const rawText = String(body.text ?? "").trim();
    if (!rawText) {
      return NextResponse.json(
        { success: false, error: "Text is required" },
        { status: 400 }
      );
    }
    // TTS API limit is 1024 chars. Truncate at a sentence boundary if possible.
    const MAX = 1000;
    let text = rawText;
    if (text.length > MAX) {
      const slice = text.slice(0, MAX);
      const lastStop = Math.max(
        slice.lastIndexOf("।"),
        slice.lastIndexOf("."),
        slice.lastIndexOf("?"),
        slice.lastIndexOf("!"),
        slice.lastIndexOf(" ")
      );
      text = (lastStop > 40 ? slice.slice(0, lastStop + 1) : slice).trim();
    }

    const speed = Math.min(2, Math.max(0.5, Number(body.speed) || 0.95));

    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    const response = await zai.audio.tts.create({
      input: text,
      voice: "tongtong",
      speed,
      response_format: "wav",
      stream: false,
    });

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(arrayBuffer));

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[/api/tts] error", err);
    return NextResponse.json(
      { success: false, error: "Could not generate audio" },
      { status: 500 }
    );
  }
}
