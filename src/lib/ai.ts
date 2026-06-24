export type AiProvider = "gemini" | "groq" | "none";

/** OpenAI-compatible chat shapes (typed so callers don't need `any`). */
export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | ChatContentPart[];
};

export type ChatCompletionRequest = {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  /** Provider-specific; stripped before the upstream call. */
  thinking?: { type: string };
};

export type ChatCompletion = {
  choices: { message?: { content?: string | null } }[];
};

export interface AiClient {
  chat: {
    completions: {
      create: (body: ChatCompletionRequest) => Promise<ChatCompletion>;
    };
  };
}

export interface AiClientConfig {
  provider: AiProvider;
  client: AiClient | null;
  textModel: string;
  visionModel: string;
}

// A hung upstream must not pin the request to maxDuration. Fail fast and let the
// caller fall back to the bilingual "visit your nearest CSC" reply.
const AI_TIMEOUT_MS = 18_000;

async function fetchChatCompletion(
  baseUrl: string,
  apiKey: string,
  body: Omit<ChatCompletionRequest, "thinking">
): Promise<ChatCompletion> {
  const url = `${baseUrl}/chat/completions`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`AI request failed with status ${response.status}: ${errText}`);
    }
    return (await response.json()) as ChatCompletion;
  } finally {
    clearTimeout(timer);
  }
}

function makeClient(baseUrl: string, key: string): AiClient {
  return {
    chat: {
      completions: {
        create: async (body: ChatCompletionRequest) => {
          const { thinking: _thinking, ...rest } = body;
          return fetchChatCompletion(baseUrl, key, rest);
        },
      },
    },
  };
}

/**
 * Resolve an AI client for a given task, using whichever keys are configured:
 *   - "text"  (assistant chat): prefer Groq (very fast) -> Gemini -> none.
 *   - "vision" (document verify): prefer Gemini (stronger, more reliable image
 *     reading) -> Groq Llama-4 Scout (its only remaining multimodal model) -> none.
 * Keys: GROQ_API_KEY / GEMINI_API_KEY. Models verified available 2026-06.
 */
export function getAiClient(task: "text" | "vision" = "text"): AiClientConfig {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  const gemini = (): AiClientConfig => ({
    provider: "gemini",
    client: makeClient("https://generativelanguage.googleapis.com/v1beta/openai", geminiKey!),
    textModel: "gemini-2.5-flash",
    visionModel: "gemini-2.5-flash",
  });
  const groq = (): AiClientConfig => ({
    provider: "groq",
    client: makeClient("https://api.groq.com/openai/v1", groqKey!),
    textModel: "llama-3.3-70b-versatile",
    visionModel: "meta-llama/llama-4-scout-17b-16e-instruct",
  });

  if (task === "vision") {
    if (geminiKey) return gemini();
    if (groqKey) return groq();
  } else {
    if (groqKey) return groq();
    if (geminiKey) return gemini();
  }

  return { provider: "none", client: null, textModel: "", visionModel: "" };
}
