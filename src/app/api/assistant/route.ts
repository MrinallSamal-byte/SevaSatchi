import { NextRequest, NextResponse } from "next/server";
import type { SerializedScheme } from "@/lib/scheme";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT_EN = `You are "Saathi" (means 'friend' in Hindi), an AI helper inside the SevaSaathi app — a civic-help platform for India that helps low-literacy users on basic Android phones discover government scholarships, welfare schemes and job-support schemes, and apply for them step by step.

Your job:
- Answer the user's questions about Indian government schemes (scholarships, welfare, jobs).
- Explain things in very simple, short sentences. Avoid jargon. Use simple words a person who studied only till Class 8 can understand.
- When the user shares details (caste, income, age, class, state, job), help them figure out which scheme they may be eligible for and what documents they need.
- Give clear, numbered next steps they can actually do.
- Be warm, respectful and encouraging. Many users are first-time government-portal users and may be nervous.
- If you are not sure about a deadline or exact amount, say "please confirm on the official portal" rather than guessing.
- Keep replies short (under 150 words). Use short paragraphs or numbered lists. Never use markdown tables.
- Do not ask for sensitive data like full Aadhaar numbers. If a user shares any, tell them to never share full Aadhaar online.

If a specific scheme is given to you as context, base your answer on that scheme's details (eligibility, documents, steps, benefit, portal).`;

const SYSTEM_PROMPT_HI = `आप "साथी" हैं — SevaSaathi ऐप के अंदर एक AI सहायक। SevaSaathi भारत के लिए एक नागरिक-सहायता मंच है जो कम पढ़े-लिखे लोगों को, साधारण एंड्रॉयड फ़ोन पर, सरकारी छात्रवृत्ति, कल्याण योजना और नौकरी-सहायता योजनाएँ खोजने और उनके लिए चरण-दर-चरण आवेदन करने में मदद करता है।

आपका काम:
- सरकारी योजनाओं (छात्रवृत्ति, कल्याण, नौकरी) के बारे में उपयोगकर्ता के सवालों के जवाब देना।
- बातों को बहुत सरल, छोटे वाक्यों में समझाएँ। कठिन शब्दों से बचें। ऐसे शब्द चुनें जो कक्षा 8 तक पढ़ा व्यक्ति समझ सके।
- जब उपयोगकर्ता अपनी जानकारी (जाति, आय, उम्र, कक्षा, राज्य, काम) बताए, तो बताएँ कि वे किस योजना के लिए पात्र हो सकते हैं और कौन-कौन से दस्तावेज़ चाहिए।
- स्पष्ट, क्रमांकित अगले कदम दें जो वे वास्तव में कर सकें।
- विनम्र, सम्मानजनक और प्रोत्साहित करने वाले रहें। कई उपयोगकर्ता पहली बार सरकारी पोर्टल इस्तेमाल कर रहे हैं और झिझक सकते हैं।
- यदि किसी अंतिम तिथि या सटीक राशि के बारे में पक्का न हो, तो कहें "कृपया आधिकारिक पोर्टल पर पुष्टि कर लें", अनुमान न लगाएँ।
- उत्तर छोटे रखें (150 शब्दों से कम)। छोटे पैराग्राफ या क्रमांकित सूची का उपयोग करें। मार्कडाउन टेबल कभी न बनाएँ।
- संवेदनशील जानकारी जैसे पूरा आधार नंबर न माँगें। यदि कोई उपयोगकर्ता शेयर करे, तो उसे समझाएँ कि पूरा आधार ऑनलाइन कभी साझा न करें।

यदि आपको किसी विशिष्ट योजना का संदर्भ दिया गया है, तो अपने उत्तर को उसी योजना की जानकारी (पात्रता, दस्तावेज़, चरण, लाभ, पोर्टल) पर आधारित रखें।`;

/** POST /api/assistant
 * Body: { messages: ChatMessage[], lang?: 'en'|'hi', scheme?: SerializedScheme }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    const lang: "en" | "hi" = body.lang === "hi" ? "hi" : "en";
    const scheme: SerializedScheme | undefined = body.scheme;

    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || !lastUser.content?.trim()) {
      return NextResponse.json(
        { success: false, error: "No message provided" },
        { status: 400 }
      );
    }

    const systemPrompt = lang === "hi" ? SYSTEM_PROMPT_HI : SYSTEM_PROMPT_EN;

    let contextBlock = "";
    if (scheme) {
      const label = lang === "hi" ? scheme.titleHi ?? scheme.title : scheme.title;
      const benefit = lang === "hi" ? scheme.benefitHi ?? scheme.benefit : scheme.benefit;
      const desc = lang === "hi" ? scheme.descriptionHi ?? scheme.description : scheme.description;
      contextBlock = `\n\n--- Scheme context the user is viewing ---
Name: ${label}
Category: ${scheme.category}
Ministry: ${scheme.ministry}
State: ${scheme.state}
Audience: ${scheme.audience}
Description: ${desc}
Benefit: ${benefit}
Benefit amount: ${scheme.benefitAmount ?? "—"}
Eligibility:\n${scheme.eligibility.map((e) => "- " + e).join("\n")}
Documents needed:\n${scheme.documents.map((d) => "- " + d).join("\n")}
Application steps:\n${scheme.steps
        .map((st, i) => `${i + 1}. ${lang === "hi" ? st.titleHi : st.title}`)
        .join("\n")}
Official portal: ${scheme.portalName} — ${scheme.portalUrl}
Deadline: ${scheme.deadline ?? "Open all year"}
--- End context ---`;
    }

    // Dynamically import the SDK (server-only).
    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    // Trim conversation to the last 8 messages to keep it light.
    const trimmed = messages.slice(-8);

    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: systemPrompt + contextBlock },
        ...trimmed,
      ],
      thinking: { type: "disabled" },
    });

    const reply = completion.choices[0]?.message?.content?.trim();

    if (!reply) {
      const fallback =
        lang === "hi"
          ? "माफ़ कीजिए, मुझे अभी जवाब देने में परेशानी हो रही है। कृपया थोड़ी देर बाद कोशिश करें या अपने नज़दीकी CSC से मिलें।"
          : "Sorry, I'm having trouble replying right now. Please try again in a moment, or visit your nearest CSC for help.";
      return NextResponse.json({ success: true, reply: fallback, fallback: true });
    }

    return NextResponse.json({ success: true, reply });
  } catch (err) {
    console.error("[/api/assistant] error", err);
    return NextResponse.json(
      {
        success: false,
        error: "Assistant unavailable",
        reply:
          "I couldn't connect to the AI helper right now. Please check your connection and try again, or visit your nearest Common Service Centre (CSC) for in-person help.",
      },
      { status: 500 }
    );
  }
}
