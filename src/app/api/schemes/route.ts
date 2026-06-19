import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeScheme } from "@/lib/scheme";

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

    let schemes = await db.scheme.findMany({
      where,
      orderBy: [{ featured: "desc" }, { title: "asc" }],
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

    return NextResponse.json({
      success: true,
      count: schemes.length,
      schemes: schemes.map(serializeScheme),
    });
  } catch (err) {
    console.error("[/api/schemes] error", err);
    return NextResponse.json(
      { success: false, error: "Failed to load schemes" },
      { status: 500 }
    );
  }
}
