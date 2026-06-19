import type { Scheme, Application } from "@prisma/client";

export type SchemeStep = {
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
};

/** Shape the raw DB row into a client-friendly object with parsed JSON. */
export type SerializedScheme = {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  ministry: string;
  state: string;
  audience: string;
  description: string;
  descriptionHi: string | null;
  benefit: string;
  benefitHi: string | null;
  benefitAmount: string | null;
  eligibility: string[];
  documents: string[];
  steps: SchemeStep[];
  portalUrl: string;
  portalName: string;
  deadline: string | null;
  icon: string;
  featured: boolean;
  lastVerifiedAt: string; // ISO date string
};

export type SerializedApplication = {
  id: string;
  sessionId: string;
  schemeId: string;
  schemeTitle: string;
  schemeIcon: string;
  schemeCategory: string;
  currentStep: number;
  completedSteps: number[];
  status: string;
  applicantName: string | null;
  updatedAt: string;
};

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function serializeScheme(s: Scheme): SerializedScheme {
  return {
    id: s.id,
    title: s.title,
    titleHi: s.titleHi,
    category: s.category,
    ministry: s.ministry,
    state: s.state,
    audience: s.audience,
    description: s.description,
    descriptionHi: s.descriptionHi,
    benefit: s.benefit,
    benefitHi: s.benefitHi,
    benefitAmount: s.benefitAmount,
    eligibility: safeParse<string[]>(s.eligibility, []),
    documents: safeParse<string[]>(s.documents, []),
    steps: safeParse<SchemeStep[]>(s.steps, []),
    portalUrl: s.portalUrl,
    portalName: s.portalName,
    deadline: s.deadline,
    icon: s.icon,
    featured: s.featured,
    lastVerifiedAt: s.lastVerifiedAt.toISOString(),
  };
}

export function serializeApplication(a: Application & { scheme?: Scheme | null }): SerializedApplication {
  return {
    id: a.id,
    sessionId: a.sessionId,
    schemeId: a.schemeId,
    schemeTitle: a.scheme?.title ?? "Scheme",
    schemeIcon: a.scheme?.icon ?? "📋",
    schemeCategory: a.scheme?.category ?? "",
    currentStep: a.currentStep,
    completedSteps: safeParse<number[]>(a.completedSteps, []),
    status: a.status,
    applicantName: a.applicantName,
    updatedAt: a.updatedAt.toISOString(),
  };
}

export const CATEGORY_META: Record<
  string,
  { label: string; labelHi: string; icon: string; color: string; chip: string }
> = {
  scholarship: {
    label: "Scholarships",
    labelHi: "छात्रवृत्ति",
    icon: "🎓",
    color: "amber",
    chip: "bg-amber-100 text-amber-900 border-amber-200",
  },
  welfare: {
    label: "Welfare",
    labelHi: "कल्याण",
    icon: "🤝",
    color: "emerald",
    chip: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  job: {
    label: "Jobs & Skill",
    labelHi: "नौकरी व कौशल",
    icon: "💼",
    color: "rose",
    chip: "bg-rose-100 text-rose-900 border-rose-200",
  },
};
