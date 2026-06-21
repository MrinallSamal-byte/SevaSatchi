import type { Job } from "@prisma/client";

export type SerializedJob = {
  id: string;
  title: string;
  employer: string | null;
  location: string | null;
  eligibility: string | null;
  startDate: string | null;
  endDate: string | null;
  applyUrl: string;
  sourceUrl: string | null;
  openStatus: string; // open | closed | unknown
  audience: string | null;
  tags: string[];
  extractedAt: string;
};

function parseTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export function serializeJob(j: Job): SerializedJob {
  return {
    id: j.id,
    title: j.title,
    employer: j.employer,
    location: j.location,
    eligibility: j.eligibility,
    startDate: j.startDate ? j.startDate.toISOString() : null,
    endDate: j.endDate ? j.endDate.toISOString() : null,
    applyUrl: j.applyUrl,
    sourceUrl: j.sourceUrl,
    openStatus: j.openStatus,
    audience: j.audience,
    tags: parseTags(j.tags),
    extractedAt: j.extractedAt.toISOString(),
  };
}
