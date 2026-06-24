import { describe, it, expect } from "vitest";
import { scoreScheme, rankSchemes, EMPTY_PROFILE, type MatchProfile } from "../src/lib/match";
import type { SerializedScheme } from "../src/lib/scheme";

function scheme(over: Partial<SerializedScheme>): SerializedScheme {
  return {
    id: "1",
    slug: "s",
    title: "Post-Matric Scholarship for SC students",
    titleHi: null,
    category: "scholarship",
    ministry: "MoSJE",
    state: "All India",
    audience: "SC students class 11 and 12",
    description: "post-matric scholarship for SC students",
    descriptionHi: null,
    benefit: "money",
    benefitHi: null,
    benefitAmount: null,
    eligibility: ["Family income up to Rs 2.5 lakh", "SC category"],
    documents: [],
    steps: [],
    portalUrl: "",
    portalName: "",
    deadline: null,
    deadlineDate: null,
    icon: "",
    featured: false,
    lastVerifiedAt: "",
    ...over,
  };
}

const SC_STUDENT: MatchProfile = {
  role: "student",
  age: "0-17",
  education: "class10",
  category: "SC",
  incomeLakh: 1,
  state: "",
};

describe("match scoring", () => {
  it("scores a matching SC student higher than an empty profile", () => {
    const s = scheme({});
    expect(scoreScheme(s, SC_STUDENT)).toBeGreaterThan(scoreScheme(s, { ...EMPTY_PROFILE }));
  });

  it("penalises income above the scheme's stated limit", () => {
    const s = scheme({});
    const under = scoreScheme(s, { ...SC_STUDENT, age: "18-45", education: "class12", incomeLakh: 1 });
    const over = scoreScheme(s, { ...SC_STUDENT, age: "18-45", education: "class12", incomeLakh: 8 });
    expect(over).toBeLessThan(under);
  });

  it("ranks the relevant scheme first and returns only positive matches", () => {
    const farmer = scheme({ id: "2", audience: "farmers", title: "Tractor subsidy", description: "for farmers", eligibility: [] });
    const ranked = rankSchemes([scheme({}), farmer], SC_STUDENT);
    expect(ranked[0].scheme.id).toBe("1");
    expect(ranked.every((r) => r.score > 0)).toBe(true);
  });
});
