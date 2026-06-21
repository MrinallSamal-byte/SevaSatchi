// Bridges the encrypted DigiLockerToken rows to the API client. Server-only.

import { db } from "@/lib/db";
import { decryptString, encryptString } from "@/lib/crypto";
import { refreshToken as dlRefresh } from "@/lib/digilocker";

/** Get a usable access token for a session, refreshing if it has expired. */
export async function getAccessToken(sessionId: string): Promise<string | null> {
  const row = await db.digiLockerToken.findFirst({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
  });
  if (!row) return null;

  if (row.expiresAt.getTime() > Date.now() + 30_000) {
    return decryptString(row.accessToken);
  }
  // Expired — try a refresh.
  if (row.refreshToken) {
    try {
      const t = await dlRefresh(decryptString(row.refreshToken));
      const expiresAt = new Date(Date.now() + (t.expires_in ?? 3600) * 1000);
      await db.digiLockerToken.update({
        where: { id: row.id },
        data: {
          accessToken: encryptString(t.access_token),
          refreshToken: t.refresh_token ? encryptString(t.refresh_token) : row.refreshToken,
          expiresAt,
        },
      });
      return t.access_token;
    } catch {
      return null;
    }
  }
  return null;
}

export async function getConnection(sessionId: string) {
  const row = await db.digiLockerToken.findFirst({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    select: { name: true, expiresAt: true },
  });
  return row ? { connected: true, name: row.name } : { connected: false, name: null };
}
