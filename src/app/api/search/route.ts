import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type SearchItem = {
  url: string;
  name: string;
  snippet: string;
  host_name: string;
  date?: string;
};

/** GET /api/search?q=xxx — live web search for the latest schemes / news.
 * Always appends "India government official" to bias toward official sources.
 */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim();
    if (!q) {
      return NextResponse.json(
        { success: false, error: "Query (q) is required" },
        { status: 400 }
      );
    }

    const num = Math.min(
      10,
      Math.max(3, Number(req.nextUrl.searchParams.get("num")) || 8)
    );

    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    const results = (await zai.functions.invoke("web_search", {
      query: `${q} India government official scheme`,
      num,
    })) as SearchItem[];

    // Light curation: surface official .gov.in / .nic.in results first.
    const isOfficial = (h: string) =>
      /gov\.in$|gov\.in\/|nic\.in$|nic\.in\/|\.gov\b|mygov|niti|pib/i.test(h);
    const official = results.filter((r) => isOfficial(r.host_name));
    const others = results.filter((r) => !isOfficial(r.host_name));
    const ordered = [...official, ...others].slice(0, num);

    return NextResponse.json({
      success: true,
      query: q,
      count: ordered.length,
      results: ordered.map((r) => ({
        title: r.name,
        url: r.url,
        snippet: r.snippet,
        host: r.host_name,
        date: r.date ?? null,
        official: isOfficial(r.host_name),
      })),
    });
  } catch (err) {
    console.error("[/api/search] error", err);
    return NextResponse.json(
      { success: false, error: "Search unavailable right now" },
      { status: 500 }
    );
  }
}
