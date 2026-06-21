import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://sevasaathi.gov.in";
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    { url: `${base}/help`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/accessibility`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    {
      url: `${base}/caseworker`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // Add every scheme page for SEO.
  const schemes = await db.scheme.findMany({ select: { slug: true, lastVerifiedAt: true } });
  for (const s of schemes) {
    entries.push({
      url: `${base}/schemes/${s.slug}`,
      lastModified: s.lastVerifiedAt,
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  return entries;
}
