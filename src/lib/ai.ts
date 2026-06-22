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

export function getAiClient(): AiClientConfig {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (geminiKey && geminiKey.trim()) {
    const key = geminiKey.trim();
    return {
      provider: "gemini",
      client: {
        chat: {
          completions: {
            create: async (body: ChatCompletionRequest) => {
              const { thinking: _thinking, ...rest } = body;
              return fetchChatCompletion("https://generativelanguage.googleapis.com/v1beta/openai", key, rest);
            }
          }
        }
      },
      textModel: "gemini-2.5-flash",
      visionModel: "gemini-2.5-flash",
    };
  }

  if (groqKey && groqKey.trim()) {
    const key = groqKey.trim();
    return {
      provider: "groq",
      client: {
        chat: {
          completions: {
            create: async (body: ChatCompletionRequest) => {
              const { thinking: _thinking, ...rest } = body;
              return fetchChatCompletion("https://api.groq.com/openai/v1", key, rest);
            }
          }
        }
      },
      textModel: "llama-3.3-70b-versatile",
      visionModel: "llama-3.2-90b-vision-preview",
    };
  }

  return {
    provider: "none",
    client: null,
    textModel: "",
    visionModel: "",
  };
}
