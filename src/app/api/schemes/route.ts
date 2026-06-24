import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeScheme } from "@/lib/scheme";
import { searchSchemeIds } from "@/lib/fts";

export const dynamic = "force-dynamic";

/** GET /api/schemes
 * Query params:
 *  - category: scholarship | welfare | job  (optional, comma-separated)
 *  - audience: free-text profile filter (optional)
 *  - state: free-text (optional)
 *  - q: search query (optional)
 *  - featured: "1" to return only featured (optional)
 */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = sp.get("category")?.trim();
    const q = sp.get("q")?.trim().toLowerCase();
    const audience = sp.get("audience")?.trim().toLowerCase();
    const state = sp.get("state")?.trim().toLowerCase();
    const featuredOnly = sp.get("featured") === "1";

    const where: Record<string, unknown> = {};
    if (featuredOnly) where.featured = true;
    if (category) {
      const cats = category.split(",").map((c) => c.trim()).filter(Boolean);
      if (cats.length === 1) where.category = cats[0];
      else if (cats.length > 1) where.category = { in: cats };
    }

    // FTS path: use SQLite FTS5 when a text query is present and long enough.
    if (q && q.length >= 2) {
      const ids = await searchSchemeIds(q, 100);
      if (ids.length > 0) {
        // Fetch matched schemes, then re-sort by FTS relevance rank order.
        const matched = await db.scheme.findMany({ where: { ...where, id: { in: ids } } });
        const idOrder = new Map(ids.map((id, i) => [id, i]));
        matched.sort((a, b) => (idOrder.get(a.id) ?? 999) - (idOrder.get(b.id) ?? 999));
        // Apply audience/state filters on FTS results if present.
        let filtered = matched;
        if (audience) filtered = filtered.filter((s) => s.audience.toLowerCase().includes(audience));
        if (state)
          filtered = filtered.filter(
            (s) =>
              s.state.toLowerCase().includes("all india") ||
              s.state.toLowerCase().includes(state)
          );
        return NextResponse.json(
          { success: true, count: filtered.length, schemes: filtered.map(serializeScheme) },
          { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } }
        );
      }
      // Fall through to JS filter if FTS finds nothing (e.g. index not yet populated).
    }

    let schemes = await db.scheme.findMany({
      where,
      orderBy: [{ featured: "desc" }, { title: "asc" }],
      take: 500, // bound the fallback scan; the FTS path above handles real text search
    });

    // Light, in-memory filtering for free-text fields (kept simple for low-end DB).
    if (q) {
      schemes = schemes.filter((s) =>
        [s.title, s.titleHi ?? "", s.description, s.benefit, s.audience, s.ministry, s.state]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    if (audience) {
      schemes = schemes.filter((s) => s.audience.toLowerCase().includes(audience));
    }
    if (state) {
      schemes = schemes.filter(
        (s) =>
          s.state.toLowerCase().includes("all india") ||
          s.state.toLowerCase().includes(state)
      );
    }

    return NextResponse.json(
      { success: true, count: schemes.length, schemes: schemes.map(serializeScheme) },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } }
    );
  } catch (err) {
    console.error("[/api/schemes] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to load schemes" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
