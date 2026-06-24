// Scheme matching engine for SevaSaathi.
//
// Extracted from the eligibility wizard's inline heuristic and upgraded to
// return *explainable* results: every match carries plain-language "why it
// matches" reasons and "what to check" cautions (bilingual EN/HI). This powers
// the friendly result cards, the eligibility wizard, the life-situation search,
// and (later) the assistant's grounded answers.
//
// Pure, dependency-free, and isomorphic (safe on server or client).

import type { SerializedScheme } from "@/lib/scheme";

export type MatchProfile = {
  /** student | worker | women | senior | other | "" */
  role: string;
  /** "0-17" | "18-45" | "46-59" | "60+" | "" */
  age: string;
  /** primary | class8 | class10 | class12 | graduate | "" */
  education: string;
  /** SC | ST | OBC | EWS | General | "" */
  category: string;
  /** annual family income in lakh (₹); 100 means "above ₹8 lakh" */
  incomeLakh: number;
  /** optional state/UT preference; "All India" schemes always qualify */
  state?: string;
};

export type Bilingual = { en: string; hi: string };

export type ScoredScheme = {
  scheme: SerializedScheme;
  score: number;
  /** Plain-language reasons this scheme was matched (shown on cards). */
  reasons: Bilingual[];
  /** Things the citizen should verify (income near limit, state, etc.). */
  cautions: Bilingual[];
};

export const EMPTY_PROFILE: MatchProfile = {
  role: "",
  age: "",
  education: "",
  category: "",
  incomeLakh: 2.5,
  state: "",
};

function hayOf(s: SerializedScheme): string {
  return [
    s.audience,
    s.eligibility.join(" "),
    s.title,
    s.titleHi ?? "",
    s.description,
    s.descriptionHi ?? "",
    s.benefit,
    s.benefitHi ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Score a scheme against a profile and explain why.
 * The numeric weights mirror the original wizard heuristic so ranking is stable;
 * the reasons/cautions are new and drive the explainable UI.
 */
export function scoreSchemeDetailed(
  s: SerializedScheme,
  p: MatchProfile
): { score: number; reasons: Bilingual[]; cautions: Bilingual[] } {
  let score = 0;
  const reasons: Bilingual[] = [];
  const cautions: Bilingual[] = [];
  const hay = hayOf(s);
  const elig = s.eligibility.join(" ").toLowerCase();

  // --- Role -----------------------------------------------------------------
  if (p.role === "student") {
    if (s.category === "scholarship") {
      score += 3;
      reasons.push({ en: "You are a student and this is a scholarship", hi: "आप छात्र हैं और यह एक छात्रवृत्ति है" });
    }
    if (/student|class|studying|matric|college|phd|school/.test(hay)) score += 2;
  } else if (p.role === "worker") {
    if (s.category === "job") {
      score += 3;
      reasons.push({ en: "Matches your need for work / skilling support", hi: "रोज़गार / कौशल सहायता की आपकी ज़रूरत से मेल खाता है" });
    }
    if (/worker|artisan|entrepreneur|business|unorganised|labour|skill/.test(hay)) {
      score += 2;
      reasons.push({ en: "Open to workers and artisans", hi: "श्रमिकों और कारीगरों के लिए उपलब्ध" });
    }
  } else if (p.role === "women") {
    if (/women|girl|female|pragati|beti/.test(hay)) {
      score += 4;
      reasons.push({ en: "Specifically supports women and girls", hi: "विशेष रूप से महिलाओं और बालिकाओं के लिए" });
    }
  } else if (p.role === "senior") {
    if (/60|old age|senior|bpl|pension/.test(hay)) {
      score += 4;
      reasons.push({ en: "Designed for senior citizens", hi: "वरिष्ठ नागरिकों के लिए बनाई गई" });
    }
  }

  // --- Age ------------------------------------------------------------------
  if (p.age === "0-17") {
    if (/class 1|class 8|pre-matric|class 10|nmms|class 7/.test(hay)) {
      score += 2;
      reasons.push({ en: "Suitable for your age / school level", hi: "आपकी आयु / विद्यालय स्तर के लिए उपयुक्त" });
    }
    if (/18\+|age 18|adult/.test(hay)) score -= 1;
  } else if (p.age === "60+") {
    if (/60|old age|senior/.test(hay)) score += 3;
  } else {
    score += 1;
  }

  // --- Education ------------------------------------------------------------
  if (s.category === "scholarship") {
    const eduHit =
      (p.education === "primary" && /pre-matric|class 1|class 8/.test(hay)) ||
      (p.education === "class8" && /pre-matric|class 8|nmms/.test(hay)) ||
      (p.education === "class10" && /post-matric|class 11|class 12/.test(hay)) ||
      (p.education === "class12" && /college|graduate|post-matric|sector/.test(hay)) ||
      (p.education === "graduate" && /college|graduate|post-grad|inspire|aicte/.test(hay));
    if (eduHit) {
      score += 2;
      reasons.push({ en: "Matches your education level", hi: "आपकी शैक्षणिक योग्यता से मेल खाता है" });
    }
  }

  // --- Social category ------------------------------------------------------
  if (p.category && p.category !== "General") {
    if (hay.includes(p.category.toLowerCase())) {
      score += 3;
      reasons.push({
        en: `Reserved / prioritised for ${p.category} category`,
        hi: `${p.category} श्रेणी के लिए आरक्षित / प्राथमिकता`,
      });
    }
  } else if (p.category === "General") {
    if (/general|all categories|any category/.test(hay)) score += 1;
  }

  // --- Income ---------------------------------------------------------------
  const incomeMatch = elig.match(/(?:rs\.?\s?|₹)\s?([0-9.]+)\s?(lakh|lakhs)/);
  if (incomeMatch) {
    const limit = parseFloat(incomeMatch[1]);
    if (!isNaN(limit)) {
      if (p.incomeLakh > limit) {
        score -= 3;
        cautions.push({
          en: `Income limit is about ₹${limit} lakh — your income may exceed it`,
          hi: `आय सीमा लगभग ₹${limit} लाख है — आपकी आय इससे अधिक हो सकती है`,
        });
      } else {
        score += 2;
        reasons.push({
          en: `Your income is within the ₹${limit} lakh limit`,
          hi: `आपकी आय ₹${limit} लाख की सीमा के भीतर है`,
        });
      }
    }
  }

  // --- State sensitivity ----------------------------------------------------
  if (p.state && p.state !== "All India" && s.state && s.state !== "All India") {
    if (s.state.toLowerCase() === p.state.toLowerCase()) {
      score += 2;
      reasons.push({ en: `Available in ${p.state}`, hi: `${p.state} में उपलब्ध` });
    } else {
      score -= 2;
      cautions.push({
        en: `This is a ${s.state} scheme — confirm it covers ${p.state}`,
        hi: `यह ${s.state} की योजना है — पुष्टि करें कि यह ${p.state} को कवर करती है`,
      });
    }
  }

  // Fallback reason so a matched card never shows an empty "why".
  if (reasons.length === 0 && score > 0) {
    reasons.push({
      en: "Generally relevant to your profile",
      hi: "आपकी प्रोफ़ाइल के लिए सामान्यतः प्रासंगिक",
    });
  }

  return { score, reasons, cautions };
}

/** Backwards-compatible numeric scorer (kept for any callers needing a number). */
export function scoreScheme(s: SerializedScheme, p: MatchProfile): number {
  return scoreSchemeDetailed(s, p).score;
}

/**
 * Rank schemes for a profile. Returns only positive matches, best first,
 * each with explainable reasons. `limit` caps the result count.
 */
export function rankSchemes(
  schemes: SerializedScheme[],
  p: MatchProfile,
  limit = 6
): ScoredScheme[] {
  return schemes
    .map((scheme) => {
      const { score, reasons, cautions } = scoreSchemeDetailed(scheme, p);
      return { scheme, score, reasons, cautions };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Coarse confidence band for a score, for a friendly badge. */
export function confidenceBand(score: number): "high" | "medium" | "low" {
  if (score >= 7) return "high";
  if (score >= 4) return "medium";
  return "low";
}

// --- Life-situation (natural-language) search --------------------------------

const STOPWORDS = new Set([
  "i", "a", "an", "the", "to", "for", "of", "and", "or", "my", "me", "is", "am",
  "are", "in", "on", "at", "need", "want", "help", "with", "have", "get", "no",
  "not", "any", "some", "please", "can", "how", "do", "we", "us", "our", "मुझे",
  "मेरा", "मेरी", "के", "लिए", "है", "हूँ", "और", "या", "में", "को", "चाहिए",
  "नहीं", "कैसे", "मदद",
]);

/** Map real-life words to the categories/keywords they imply. */
const INTENT_HINTS: { test: RegExp; boost: string[] }[] = [
  { test: /job|work|employ|unemploy|naukri|rozgar|नौकरी|रोज़गार|काम/, boost: ["job", "worker", "employment", "skill"] },
  { test: /school|study|college|fees|exam|scholarship|chhatra|padh|पढ़|छात्र|स्कूल|कॉलेज|फीस/, boost: ["scholarship", "student", "education"] },
  { test: /pension|old|senior|widow|वृद्ध|पेंशन|बुज़ुर्ग/, boost: ["pension", "old age", "senior"] },
  { test: /health|hospital|medical|illness|bimari|इलाज|अस्पताल|स्वास्थ्य|बीमा/, boost: ["health", "ayushman", "insurance"] },
  { test: /house|home|ghar|awas|घर|आवास|मकान/, boost: ["housing", "awas", "house"] },
  { test: /loan|business|shop|udyam|vyapar|लोन|ऋण|व्यापार|दुकान/, boost: ["loan", "mudra", "business", "entrepreneur"] },
  { test: /girl|daughter|woman|beti|mahila|बेटी|महिला|लड़की/, boost: ["women", "girl", "beti"] },
  { test: /farm|kisan|agri|खेत|किसान/, boost: ["farmer", "rural", "agriculture"] },
];

/**
 * Free-text "describe your situation" search. Tokenises the user's plain words,
 * expands them with intent hints (job → employment/skill, etc.), and ranks
 * schemes by keyword overlap. Fully offline — no AI/network needed.
 */
export function searchSchemesByText(
  schemes: SerializedScheme[],
  text: string,
  limit = 6
): ScoredScheme[] {
  const lower = text.toLowerCase();
  const tokens = lower
    .split(/[^a-z0-9ऀ-ॿ]+/i)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));

  // Expand with intent-hint keywords.
  const keywords = new Set<string>(tokens);
  for (const { test, boost } of INTENT_HINTS) {
    if (test.test(lower)) boost.forEach((b) => keywords.add(b));
  }
  if (keywords.size === 0) return [];

  return schemes
    .map((scheme) => {
      const hay = hayOf(scheme);
      const hits: string[] = [];
      let score = 0;
      for (const k of keywords) {
        if (hay.includes(k)) {
          score += 1;
          if (hits.length < 4 && tokens.includes(k)) hits.push(k);
        }
      }
      const reasons: Bilingual[] =
        hits.length > 0
          ? [{ en: `Matches: ${hits.join(", ")}`, hi: `मेल: ${hits.join(", ")}` }]
          : score > 0
          ? [{ en: "Related to what you described", hi: "आपके विवरण से संबंधित" }]
          : [];
      return { scheme, score, reasons, cautions: [] as Bilingual[] };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
