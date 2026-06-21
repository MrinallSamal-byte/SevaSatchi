export type AiProvider = "gemini" | "groq" | "none";

export interface AiClient {
  chat: {
    completions: {
      create: (body: { model: string; messages: any[]; [key: string]: any }) => Promise<any>;
    };
  };
}

export interface AiClientConfig {
  provider: AiProvider;
  client: AiClient | null;
  textModel: string;
  visionModel: string;
}

async function fetchChatCompletion(baseUrl: string, apiKey: string, body: any) {
  const url = `${baseUrl}/chat/completions`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI request failed with status ${response.status}: ${errText}`);
  }
  return await response.json();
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
            create: async (body: any) => {
              const { thinking, ...rest } = body;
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
            create: async (body: any) => {
              const { thinking, ...rest } = body;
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
