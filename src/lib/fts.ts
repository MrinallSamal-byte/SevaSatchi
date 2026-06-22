import { db } from "@/lib/db";

// The DDL below is idempotent but still costs round-trips on the hot search and
// RAG-retrieval paths. Run it at most once per process.
let ftsReady: Promise<void> | null = null;

/** Ensure the FTS5 virtual table and sync triggers exist (once per process). */
export async function ensureFts(): Promise<void> {
  if (!ftsReady) {
    ftsReady = doEnsureFts().catch((e) => {
      // Allow a later retry if the one-time bootstrap failed.
      ftsReady = null;
      throw e;
    });
  }
  return ftsReady;
}

async function doEnsureFts() {
  await db.$executeRawUnsafe(`
    CREATE VIRTUAL TABLE IF NOT EXISTS scheme_fts USING fts5(
      id UNINDEXED,
      title,
      titleHi,
      description,
      audience,
      ministry,
      benefit,
      content='Scheme',
      content_rowid='rowid'
    )
  `);
  // Triggers keep the FTS index in sync whenever Scheme rows change.
  await db.$executeRawUnsafe(`
    CREATE TRIGGER IF NOT EXISTS scheme_ai AFTER INSERT ON Scheme BEGIN
      INSERT INTO scheme_fts(rowid, id, title, titleHi, description, audience, ministry, benefit)
      VALUES (new.rowid, new.id, new.title, new.titleHi, new.description, new.audience, new.ministry, new.benefit);
    END
  `);
  await db.$executeRawUnsafe(`
    CREATE TRIGGER IF NOT EXISTS scheme_ad AFTER DELETE ON Scheme BEGIN
      INSERT INTO scheme_fts(scheme_fts, rowid, id, title, titleHi, description, audience, ministry, benefit)
      VALUES ('delete', old.rowid, old.id, old.title, old.titleHi, old.description, old.audience, old.ministry, old.benefit);
    END
  `);
  await db.$executeRawUnsafe(`
    CREATE TRIGGER IF NOT EXISTS scheme_au AFTER UPDATE ON Scheme BEGIN
      INSERT INTO scheme_fts(scheme_fts, rowid, id, title, titleHi, description, audience, ministry, benefit)
      VALUES ('delete', old.rowid, old.id, old.title, old.titleHi, old.description, old.audience, old.ministry, old.benefit);
      INSERT INTO scheme_fts(rowid, id, title, titleHi, description, audience, ministry, benefit)
      VALUES (new.rowid, new.id, new.title, new.titleHi, new.description, new.audience, new.ministry, new.benefit);
    END
  `);
}

/** Rebuild the FTS index from the Scheme table. Run after bulk imports. */
export async function rebuildFts() {
  await ensureFts();
  await db.$executeRawUnsafe(`INSERT INTO scheme_fts(scheme_fts) VALUES('rebuild')`);
}

/**
 * Full-text search schemes. Returns scheme IDs ranked by relevance.
 * Falls back gracefully to empty array on error.
 */
export async function searchSchemeIds(query: string, limit = 20): Promise<string[]> {
  try {
    await ensureFts();
    // Wrap each token with a wildcard for prefix matching
    const ftsQuery = query
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => `"${w.replace(/"/g, '""')}"*`)
      .join(" ");

    if (!ftsQuery) return [];

    const rows = await db.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id FROM scheme_fts WHERE scheme_fts MATCH ? ORDER BY rank LIMIT ?`,
      ftsQuery,
      limit
    );
    return rows.map((r) => r.id);
  } catch (err) {
    console.error("[fts] searchSchemeIds error:", err);
    return [];
  }
}
