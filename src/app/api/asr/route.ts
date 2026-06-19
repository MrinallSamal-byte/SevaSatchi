import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/asr — transcribe a short voice clip to text.
 * Body: { audio: string (base64, data URL or raw), lang?: 'en'|'hi' }
 * Returns { success, text }.
 */
export async function POST(req: NextRequest) {
  try {
    // Rate limit: 20 transcriptions/hour per IP.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
    if (!rateLimit(`asr:${ip}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many voice requests. Please wait a little." },
        { status: 429 }
      );
    }

    const body = await req.json();
    let audio = String(body.audio ?? "").trim();
    if (!audio) {
      return NextResponse.json(
        { success: false, error: "Audio is required" },
        { status: 400 }
      );
    }

    // Strip data-URL prefix if present ("data:audio/webm;base64,AAAA...").
    const commaIdx = audio.indexOf(",");
    if (commaIdx > 0 && audio.slice(0, commaIdx).includes("base64")) {
      audio = audio.slice(commaIdx + 1);
    }

    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    const response = await zai.audio.asr.create({
      file_base64: audio,
    });

    const text = (response as { text?: string }).text?.trim() ?? "";

    if (!text) {
      return NextResponse.json({
        success: false,
        error: "Could not understand the audio. Please try speaking again.",
        text: "",
      });
    }

    return NextResponse.json({ success: true, text });
  } catch (err) {
    console.error("[/api/asr] error", err);
    return NextResponse.json(
      {
        success: false,
        error: "Voice input unavailable right now. Please type your question.",
        text: "",
      },
      { status: 500 }
    );
  }
}
