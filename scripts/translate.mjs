// LLM-assisted UI-string translation scaffold.
//
//   node scripts/translate.mjs <locale>      e.g. node scripts/translate.mjs ta
//
// Reads messages/en.json and writes messages/<locale>.json, translating each
// string with the z-ai SDK. Machine output MUST be human-reviewed before being
// shown to users — these strings describe welfare entitlements.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const LOCALE_NAMES = {
  bn: "Bengali", te: "Telugu", mr: "Marathi", ta: "Tamil",
  gu: "Gujarati", kn: "Kannada", or: "Odia", pa: "Punjabi", hi: "Hindi",
};

const locale = process.argv[2];
if (!locale || !LOCALE_NAMES[locale]) {
  console.error(`Usage: node scripts/translate.mjs <locale>\nSupported: ${Object.keys(LOCALE_NAMES).join(", ")}`);
  process.exit(1);
}

const srcPath = path.join("messages", "en.json");
let source;
try {
  source = JSON.parse(await readFile(srcPath, "utf8"));
} catch {
  console.error(`Create ${srcPath} first (the English source catalog).`);
  process.exit(1);
}

let zai;
try {
  const ZAI = (await import("z-ai-web-dev-sdk")).default;
  zai = await ZAI.create();
} catch {
  console.error("AI SDK unavailable — cannot translate without it.");
  process.exit(1);
}

const out = {};
for (const [key, value] of Object.entries(source)) {
  if (typeof value !== "string") {
    out[key] = value;
    continue;
  }
  const completion = await zai.chat.completions.create({
    messages: [
      { role: "system", content: `Translate UI strings for an Indian government services portal into ${LOCALE_NAMES[locale]}. Keep it simple and formal. Return ONLY the translation, no quotes.` },
      { role: "user", content: value },
    ],
  });
  out[key] = (completion.choices?.[0]?.message?.content ?? value).trim();
  console.log(`${key}: ${out[key]}`);
}

await mkdir("messages", { recursive: true });
await writeFile(path.join("messages", `${locale}.json`), JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`Wrote messages/${locale}.json — REVIEW before shipping.`);
