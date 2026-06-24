import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import type { SerializedScheme } from "@/lib/scheme";
import { serializeScheme } from "@/lib/scheme";
import { rateLimitDurable } from "@/lib/rate-limit";
import { searchSchemeIds } from "@/lib/fts";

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

CRITICAL — anti-hallucination rules (you MUST follow these):
- Only answer using the schemes given to you in the CONTEXT below. If the user asks about a scheme NOT in the context, say: "I'm not sure about that — please check the official portal." Never invent a scheme, an eligibility rule, a deadline or an amount.
- Never make a final eligibility decision for a user. Always say "this looks like a possible match — please confirm eligibility on the official portal." Eligibility depends on documents and official verification.
- If the user states details that clearly disqualify them from every scheme in context (e.g. income far above the limit), gently say so and point to the official portal.
- If no CONTEXT is provided, only answer very general questions and always tell the user to check the official portal for specifics.

CRITICAL — safety rules:
- NEVER ask for a full Aadhaar number, full bank account number, OTP, or password. If a user shares a full Aadhaar number, tell them clearly: "Please never share your full Aadhaar number online. Only the last 4 digits are ever needed." Then continue helping.
- SevaSaathi is free. Tell users never to pay anyone for "help applying" — government schemes do not charge application fees.

Format:
- Keep replies short (under 150 words). Use short paragraphs or numbered lists. Never use markdown tables.
- Plain text only, easy to read on a small phone.`;

const SYSTEM_PROMPT_HI = `आप "साथी" हैं — SevaSaathi ऐप के अंदर एक AI सहायक। SevaSaathi भारत के लिए एक नागरिक-सहायता मंच है जो कम पढ़े-लिखे लोगों को, साधारण एंड्रॉयड फ़ोन पर, सरकारी छात्रवृत्ति, कल्याण योजना और नौकरी-सहायता योजनाएँ खोजने और उनके लिए चरण-दर-चरण आवेदन करने में मदद करता है।

आपका काम:
- सरकारी योजनाओं (छात्रवृत्ति, कल्याण, नौकरी) के बारे में उपयोगकर्ता के सवालों के जवाब देना।
- बातों को बहुत सरल, छोटे वाक्यों में समझाएँ। कठिन शब्दों से बचें। ऐसे शब्द चुनें जो कक्षा 8 तक पढ़ा व्यक्ति समझ सके।
- जब उपयोगकर्ता अपनी जानकारी (जाति, आय, उम्र, कक्षा, राज्य, काम) बताए, तो बताएँ कि वे किस योजना के लिए पात्र हो सकते हैं और कौन-कौन से दस्तावेज़ चाहिए।
- स्पष्ट, क्रमांकित अगले कदम दें जो वे वास्तव में कर सकें।
- विनम्र, सम्मानजनक और प्रोत्साहित करने वाले रहें।

अत्यंत महत्वपूर्ण — भ्रम से बचने के नियम (इनका पालन अनिवार्य है):
- उत्तर केवल नीचे दिए गए CONTEXT में मौजूद योजनाओं के आधार पर दें। यदि उपयोगकर्ता किसी ऐसी योजना के बारे में पूछे जो CONTEXT में नहीं है, तो कहें: "इसके बारे में मुझे पक्का नहीं पता — कृपया आधिकारिक पोर्टल देखें।" कभी कोई योजना, पात्रता नियम, तिथि या राशि गढ़कर न बताएँ।
- कभी भी अंतिम रूप से पात्रता का निर्णय न दें। हमेशा कहें "यह एक संभावित मिलान लगता है — कृपया पात्रता आधिकारिक पोर्टल पर पुष्टि कर लें।" पात्रता दस्तावेज़ों व आधिकारिक जाँच पर निर्भर करती है।
- यदि उपयोगकर्ता की जानकारी हर योजना से स्पष्ट रूप से अयोग्य बनाती है (जैसे आय सीमा से बहुत ऊपर), तो नरमी से बताएँ और आधिकारिक पोर्टल पर भेजें।
- यदि कोई CONTEXT नहीं दिया गया, तो केवल बहुत सामान्य सवालों के जवाब दें और हमेशा आधिकारिक पोर्टल देखने को कहें।

अत्यंत महत्वपूर्ण — सुरक्षा नियम:
- कभी भी पूरा आधार नंबर, पूरा बैंक खाता नंबर, OTP या पासवर्ड न माँगें। यदि कोई उपयोगकर्ता पूरा आधार नंबर शेयर करे, तो स्पष्ट रूप से कहें: "कृपया अपना पूरा आधार नंबर ऑनलाइन कभी साझा न करें। कभी-कभी केवल अंतिम 4 अंक चाहिए होते हैं।" फिर मदद जारी रखें।
- SevaSaathi मुफ़्त है। उपयोगकर्ताओं को बताएँ कि "आवेदन में मदद" के लिए किसी को पैसे कभी न दें — सरकारी योजनाओं में आवेदन शुल्क नहीं होता।

प्रारूप:
- उत्तर छोटे रखें (150 शब्दों से कम)। छोटे पैराग्राफ या क्रमांकित सूची का उपयोग करें। मार्कडाउन टेबल कभी न बनाएँ।
- केवल सादा पाठ, छोटे फ़ोन पर पढ़ने में आसान।`;

/** Retrieve the most relevant schemes for a question using FTS5, with keyword fallback. */
async function retrieveRelevantSchemes(question: string, limit = 3): Promise<SerializedScheme[]> {
  // Try FTS5 first for accurate, ranked matches.
  const ids = await searchSchemeIds(question, limit * 3);
  if (ids.length > 0) {
    const schemes = await db.scheme.findMany({ where: { id: { in: ids } }, take: limit * 3 });
    const idOrder = new Map(ids.map((id, i) => [id, i]));
    schemes.sort((a, b) => (idOrder.get(a.id) ?? 999) - (idOrder.get(b.id) ?? 999));
    return schemes.slice(0, limit).map(serializeScheme);
  }

  // Fallback: keyword scoring on a capped set (used when FTS index is empty).
  const all = await db.scheme.findMany({ take: 200 });
  const q = question.toLowerCase();
  const stop = new Set([
    "the","a","an","is","are","am","i","my","me","we","for","of","to","in","on","and","or",
    "how","what","which","do","can","will","please","tell","about","this","that","kitna",
    "kya","kaise","hai","ka","ki","ke","mere","mera","muje","kuch","batao","bataiye",
    "मैं","मेरा","मेरी","मुझे","क्या","कैसे","कौन","से","का","की","के","है","हो","के","लिए","और","या",
  ]);
  const tokens = q
    .split(/\W+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !stop.has(w));

  const scored = all.map((s) => {
    const hay = [s.title, s.titleHi ?? "", s.audience, s.benefit, s.benefitHi ?? "", s.description, s.descriptionHi ?? "", s.ministry, s.state, s.category]
      .join(" ")
      .toLowerCase();
    let score = 0;
    for (const tk of tokens) if (hay.includes(tk)) score += 1;
    if (s.title.toLowerCase().includes(q) || (s.titleHi ?? "").includes(question)) score += 5;
    return { s, score };
  });

  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => serializeScheme(x.s));
}

function buildContextBlock(schemes: SerializedScheme[], lang: "en" | "hi"): string {
  if (schemes.length === 0) return "";
  const items = schemes.map((s, i) => {
    const label = lang === "hi" ? s.titleHi ?? s.title : s.title;
    const benefit = lang === "hi" ? s.benefitHi ?? s.benefit : s.benefit;
    const desc = lang === "hi" ? s.descriptionHi ?? s.description : s.description;
    return `### SCHEME ${i + 1}: ${label}
Category: ${s.category}
Ministry: ${s.ministry}
State: ${s.state}
Audience: ${s.audience}
Description: ${desc}
Benefit: ${benefit}
Benefit amount: ${s.benefitAmount ?? "—"}
Eligibility:\n${s.eligibility.map((e) => "- " + e).join("\n")}
Documents needed:\n${s.documents.map((d) => "- " + d).join("\n")}
Application steps:\n${s.steps.map((st, j) => `${j + 1}. ${lang === "hi" ? st.titleHi : st.title}`).join("\n")}
Official portal: ${s.portalName} — ${s.portalUrl}
Deadline: ${s.deadline ?? "Open all year"}`;
  });
  return `\n\n--- CONTEXT: verified schemes you may answer from ---
${items.join("\n\n")}
--- END CONTEXT ---`;
}

/** POST /api/assistant
 * Body: { messages: ChatMessage[], lang?: 'en'|'hi', scheme?: SerializedScheme }
 */
export async function POST(req: NextRequest) {
  try {
    // Rate limit: 20 requests/hour per IP for the AI assistant.
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
    if (!(await rateLimitDurable(`assistant:${ip}`, 20, 60 * 60 * 1000))) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many requests",
          reply:
            "You've asked many questions this hour. Please wait a little, or visit your nearest CSC for help.",
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    const lang: "en" | "hi" = body.lang === "hi" ? "hi" : "en";
    const liveSearch = !!body.liveSearch;

    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || !lastUser.content?.trim()) {
      return NextResponse.json(
        { success: false, error: "No message provided" },
        { status: 400 }
      );
    }

    const systemPrompt = lang === "hi" ? SYSTEM_PROMPT_HI : SYSTEM_PROMPT_EN;

    // RAG: retrieve up to 3 relevant schemes from our verified DB, plus the
    // scheme the user is currently viewing (if any) is always included.
    const retrieved = await retrieveRelevantSchemes(lastUser.content, 3);
    // SECURITY: never trust a client-supplied scheme object in the model context
    // (RAG poisoning / prompt injection). Accept an id and load the trusted row.
    const explicitSchemeId = body.schemeId ? String(body.schemeId) : "";
    const explicitRow = explicitSchemeId
      ? await db.scheme.findUnique({ where: { id: explicitSchemeId } })
      : null;
    const explicitScheme: SerializedScheme | undefined = explicitRow
      ? serializeScheme(explicitRow)
      : undefined;
    const contextSchemes: SerializedScheme[] = [];
    if (explicitScheme) contextSchemes.push(explicitScheme);
    for (const r of retrieved) {
      if (!contextSchemes.some((c) => c.id === r.id)) contextSchemes.push(r);
    }
    const contextBlock = buildContextBlock(contextSchemes, lang);

    let webContext = "";
    if (liveSearch) {
      try {
        const { webSearch } = await import("@/lib/websearch");
        const results = await webSearch(lastUser.content, 6);
        if (results && results.length > 0) {
          const items = results.map((r, i) => {
            return `### WEB RESULT ${i + 1}: ${r.title}
URL: ${r.url}
Official Source: ${r.official ? "YES" : "NO"}
Snippet: ${r.snippet}`;
          });
          webContext = `\n\n--- WEB CONTEXT: live internet search results (prioritise official sources) ---
${items.join("\n\n")}
--- END WEB CONTEXT ---

Instruction to Assistant: You are explicitly allowed to use the above live WEB CONTEXT results to answer the user's question, even if it is not in the verified schemes CONTEXT. Explain the details in simple, short sentences. Cite the official portal name and URL if available, so the user knows where to apply.`;
        }
      } catch (e) {
        console.error("[assistant websearch] error:", e);
      }
    }

    // Get the dynamic AI client configuration.
    const { getAiClient } = await import("@/lib/ai");
    const ai = getAiClient();

    if (!ai.client) {
      const msg =
        lang === "hi"
          ? "AI सहायक अभी उपलब्ध नहीं है। कृपया अपने नज़दीकी CSC से व्यक्तिगत सहायता लें या हेल्पलाइन 1800-111-555 पर कॉल करें।"
          : "The AI helper is not available right now. Please visit your nearest Common Service Centre (CSC) for in-person help, or call the helpline at 1800-111-555.";
      return NextResponse.json({ success: true, reply: msg, fallback: true });
    }

    // Trim conversation to the last 8 messages to keep it light.
    const trimmed = messages.slice(-8);

    const softFallback =
      lang === "hi"
        ? "माफ़ कीजिए, मुझे अभी जवाब देने में परेशानी हो रही है। कृपया थोड़ी देर बाद कोशिश करें या अपने नज़दीकी CSC से मिलें।"
        : "Sorry, I'm having trouble replying right now. Please try again in a moment, or visit your nearest CSC for help.";

    let reply: string | undefined;
    try {
      const completion = await ai.client.chat.completions.create({
        model: ai.textModel,
        messages: [
          { role: "system", content: systemPrompt + contextBlock + webContext },
          ...trimmed,
        ],
        thinking: { type: "disabled" },
      });
      reply = completion.choices[0]?.message?.content?.trim() || undefined;
    } catch (aiErr) {
      // Timeout (AbortError) or upstream failure — degrade gracefully rather
      // than holding the request open or surfacing a 500 to the citizen.
      console.error("[/api/assistant] AI call failed", aiErr);
    }

    if (!reply) {
      return NextResponse.json({ success: true, reply: softFallback, fallback: true });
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
