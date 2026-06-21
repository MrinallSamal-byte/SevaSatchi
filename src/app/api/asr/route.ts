import { NextRequest, NextResponse } from "next/server";
import { rateLimitDurable } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!(await rateLimitDurable(`asr:${ip}`, 10, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const lang = (formData.get("lang") as string) ?? "en";

    if (!audioFile) {
      return NextResponse.json({ success: false, error: "No audio provided" }, { status: 400 });
    }

    // Try Groq Whisper first (free, fast), then fall back to browser-only.
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey?.trim()) {
      const gFormData = new FormData();
      gFormData.append("file", audioFile, "audio.webm");
      gFormData.append("model", "whisper-large-v3");
      gFormData.append("language", lang === "hi" ? "hi" : "en");
      gFormData.append("response_format", "json");

      const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${groqKey.trim()}` },
        body: gFormData,
      });

      if (res.ok) {
        const data = await res.json() as { text?: string };
        if (data.text?.trim()) {
          return NextResponse.json({ success: true, text: data.text.trim() });
        }
      }
    }

    // No transcription service configured — client should use Web Speech API.
    return NextResponse.json(
      { success: false, error: "No transcription service configured. Use voice in supported browsers." },
      { status: 503 }
    );
  } catch (err) {
    console.error("[/api/asr] error", err);
    return NextResponse.json({ success: false, error: "Transcription failed" }, { status: 500 });
  }
}
