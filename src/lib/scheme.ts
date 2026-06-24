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
  slug: string;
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
  deadlineDate: string | null; // ISO date string for reminder computation
  icon: string;
  featured: boolean;
  lastVerifiedAt: string; // ISO date string
};

export type StatusEntry = { status: string; at: string; note?: string };

export type SerializedApplication = {
  id: string;
  sessionId: string;
  schemeId: string;
  schemeSlug: string;
  schemeTitle: string;
  schemeIcon: string;
  schemeCategory: string;
  schemeStepsTotal: number;
  currentStep: number;
  completedSteps: number[];
  status: string;
  statusHistory: StatusEntry[];
  referenceNumber: string | null;
  reminderOptIn: boolean;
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
    slug: s.slug,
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
    deadlineDate: s.deadlineDate ? s.deadlineDate.toISOString() : null,
    icon: s.icon,
    featured: s.featured,
    lastVerifiedAt: s.lastVerifiedAt.toISOString(),
  };
}

/** Only the scheme fields serializeApplication needs (lets callers use a narrow select). */
export type SchemeSummary = Pick<Scheme, "slug" | "title" | "icon" | "category" | "steps">;

export function serializeApplication(a: Application & { scheme?: SchemeSummary | null }): SerializedApplication {
  return {
    id: a.id,
    sessionId: a.sessionId,
    schemeId: a.schemeId,
    schemeSlug: a.scheme?.slug ?? "",
    schemeTitle: a.scheme?.title ?? "Scheme",
    schemeIcon: a.scheme?.icon ?? "📋",
    schemeCategory: a.scheme?.category ?? "",
    schemeStepsTotal: safeParse<SchemeStep[]>(a.scheme?.steps, []).length,
    currentStep: a.currentStep,
    completedSteps: safeParse<number[]>(a.completedSteps, []),
    status: a.status,
    statusHistory: safeParse<StatusEntry[]>(a.statusHistory, []),
    referenceNumber: a.referenceNumber,
    reminderOptIn: a.reminderOptIn,
    applicantName: a.applicantName,
    updatedAt: a.updatedAt.toISOString(),
  };
}

export const CATEGORY_META: Record<
  string,
  { label: string; labelHi: string; mark: string; chip: string }
> = {
  scholarship: {
    label: "Scholarship",
    labelHi: "छात्रवृत्ति",
    mark: "SCH",
    chip: "bg-background text-primary border-primary",
  },
  welfare: {
    label: "Welfare Scheme",
    labelHi: "कल्याण योजना",
    mark: "WEL",
    chip: "bg-background text-primary border-primary",
  },
  job: {
    label: "Employment & Skill",
    labelHi: "रोज़गार व कौशल",
    mark: "JOB",
    chip: "bg-background text-primary border-primary",
  },
};
