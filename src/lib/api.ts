import type {
  SerializedScheme,
  SerializedApplication,
} from "@/lib/scheme";

async function jfetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json()) as T;
  if (!res.ok || !(data as { success?: boolean }).success) {
    const msg = (data as { error?: string }).error ?? "Request failed";
    throw new Error(msg);
  }
  return data;
}

export type SchemesResponse = {
  success: boolean;
  count: number;
  schemes: SerializedScheme[];
};

export type ApplicationsResponse = {
  success: boolean;
  count: number;
  applications: SerializedApplication[];
};

export type SaveAppResponse = {
  success: boolean;
  application: SerializedApplication;
};

export type AssistantResponse = {
  success: boolean;
  reply: string;
  fallback?: boolean;
};

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  host: string;
  date: string | null;
  official: boolean;
};
export type SearchResponse = {
  success: boolean;
  query: string;
  count: number;
  results: SearchResult[];
  error?: string;
};

/**
 * Establish (or read) the server session. This sets the httpOnly signed session
 * cookie that authorizes all per-user data routes and returns the canonical
 * session id so the client keys its UI/query cache to the same value.
 */
export async function fetchSession(): Promise<string> {
  const res = await fetch("/api/session", { credentials: "same-origin" });
  const data = (await res.json()) as { success: boolean; sessionId: string };
  if (!res.ok || !data.success || !data.sessionId) {
    throw new Error("Could not establish session");
  }
  return data.sessionId;
}

export async function fetchSchemes(params: {
  category?: string;
  q?: string;
  audience?: string;
  state?: string;
  featured?: boolean;
} = {}): Promise<SerializedScheme[]> {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.audience) sp.set("audience", params.audience);
  if (params.state) sp.set("state", params.state);
  if (params.featured) sp.set("featured", "1");
  const data = await jfetch<SchemesResponse>(`/api/schemes?${sp.toString()}`);
  return data.schemes;
}

export async function fetchApplications(
  sessionId: string
): Promise<SerializedApplication[]> {
  const data = await jfetch<ApplicationsResponse>(
    `/api/applications?sessionId=${encodeURIComponent(sessionId)}`
  );
  return data.applications;
}

export async function saveApplication(input: {
  sessionId: string;
  schemeId: string;
  currentStep?: number;
  completedSteps?: number[];
  status?: string;
  applicantName?: string;
  referenceNumber?: string;
  reminderOptIn?: boolean;
  statusHistory?: { status: string; at: string; note?: string }[];
}): Promise<SerializedApplication> {
  const data = await jfetch<SaveAppResponse>(`/api/applications`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.application;
}

export async function askAssistant(input: {
  messages: { role: "user" | "assistant"; content: string }[];
  lang: "en" | "hi";
  scheme?: SerializedScheme;
  liveSearch?: boolean;
}): Promise<string> {
  const data = await jfetch<AssistantResponse>(`/api/assistant`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.reply;
}

export async function fetchSearch(q: string, num = 8): Promise<SearchResult[]> {
  const data = await jfetch<SearchResponse>(
    `/api/search?q=${encodeURIComponent(q)}&num=${num}`
  );
  return data.results;
}

/**
 * Real-time web search as the user types.
 * - Abortable: pass an AbortSignal so stale in-flight requests are cancelled
 *   when the user keeps typing.
 * - Cached: identical recent queries reuse their result within the session
 *   (cheap LRU, avoids hammering the search API on every keystroke).
 */
const searchCache = new Map<string, { results: SearchResult[]; at: number }>();
const SEARCH_CACHE_MS = 5 * 60 * 1000; // 5 minutes

export async function submitFeedback(input: {
  sessionId?: string;
  kind: "general" | "outdated_scheme" | "bug" | "suggestion";
  schemeId?: string;
  message: string;
}): Promise<void> {
  await jfetch<{ success: boolean }>(`/api/feedback`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchSearchLive(
  q: string,
  num = 8,
  signal?: AbortSignal
): Promise<SearchResult[]> {
  const key = `${q.trim().toLowerCase()}|${num}`;
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < SEARCH_CACHE_MS) {
    return cached.results;
  }
  const res = await fetch(
    `/api/search?q=${encodeURIComponent(q.trim())}&num=${num}`,
    { signal }
  );
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error((e as { error?: string }).error ?? "Search failed");
  }
  const data = (await res.json()) as SearchResponse;
  if (!data.success) {
    throw new Error(data.error ?? "Search failed");
  }
  searchCache.set(key, { results: data.results, at: Date.now() });
  // Keep the cache small.
  if (searchCache.size > 40) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  return data.results;
}

