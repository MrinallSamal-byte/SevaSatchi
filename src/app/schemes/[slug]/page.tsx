import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { serializeScheme, CATEGORY_META } from "@/lib/scheme";
import { SchemePageClient } from "./scheme-page-client";

export const dynamic = "force-dynamic";
export const dynamicParams = true;

/** Pre-render seeded scheme pages at build time when DB is available. */
export async function generateStaticParams() {
  try {
    const schemes = await db.scheme.findMany({ select: { slug: true } });
    return schemes.map((s) => ({ slug: s.slug }));
  } catch {
    return [];
  }
}

async function getScheme(slug: string) {
  const s = await db.scheme.findUnique({ where: { slug } });
  if (!s) return null;
  return serializeScheme(s);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const scheme = await getScheme(slug);
  if (!scheme) return { title: "Scheme not found — SevaSaathi Portal" };
  const title = `${scheme.title} — Eligibility, Documents & How to Apply | SevaSaathi Portal`;
  return {
    title,
    description: scheme.description.slice(0, 155),
    alternates: {
      // hreflang for bilingual indexing (Hindi page would live at /hi/schemes/[slug]
      // once full Hindi routing is enabled; for now both point here).
      languages: {
        en: `/schemes/${scheme.slug}`,
        hi: `/schemes/${scheme.slug}`,
      },
    },
    openGraph: {
      title,
      description: scheme.description.slice(0, 155),
      type: "article",
      url: `/schemes/${scheme.slug}`,
    },
  };
}

export default async function SchemePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const scheme = await getScheme(slug);
  if (!scheme) notFound();

  const meta = CATEGORY_META[scheme.category] ?? CATEGORY_META.scholarship;
  const verifiedLabel = new Date(scheme.lastVerifiedAt).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // schema.org/GovernmentService — enables rich results + AI-search citation.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "GovernmentService",
    name: scheme.title,
    alternateName: scheme.titleHi ?? undefined,
    serviceType: scheme.category,
    provider: { "@type": "GovernmentOrganization", name: scheme.ministry },
    areaServed: scheme.state,
    audience: { "@type": "Audience", audienceType: scheme.audience },
    url: scheme.portalUrl,
    description: scheme.description,
    award: scheme.benefit,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SchemePageClient scheme={scheme} meta={meta} verifiedLabel={verifiedLabel} />
    </>
  );
}
