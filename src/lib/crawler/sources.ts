// Official Government of India portals the background crawler + scan prioritise.
// Seeded into the Source table; used to bias discovery toward official sources.

export type SeedSource = {
  host: string;
  name: string;
  url: string;
  kind?: "portal" | "search" | "api";
  official?: boolean;
};

export const SEED_SOURCES: SeedSource[] = [
  { host: "myscheme.gov.in", name: "myScheme — National Scheme Portal", url: "https://www.myscheme.gov.in" },
  { host: "scholarships.gov.in", name: "National Scholarship Portal", url: "https://scholarships.gov.in" },
  { host: "eshram.gov.in", name: "e-SHRAM (Unorganised Workers)", url: "https://eshram.gov.in" },
  { host: "ncs.gov.in", name: "National Career Service", url: "https://www.ncs.gov.in" },
  { host: "pmkvyofficial.org", name: "PMKVY (Skill Training)", url: "https://www.pmkvyofficial.org", official: false },
  { host: "pmvishwakarma.gov.in", name: "PM Vishwakarma", url: "https://pmvishwakarma.gov.in" },
  { host: "pmaymis.gov.in", name: "PM Awas Yojana (Urban)", url: "https://pmaymis.gov.in" },
  { host: "pmayg.nic.in", name: "PM Awas Yojana (Gramin)", url: "https://pmayg.nic.in" },
  { host: "pmjay.gov.in", name: "Ayushman Bharat PM-JAY", url: "https://pmjay.gov.in" },
  { host: "umang.gov.in", name: "UMANG", url: "https://web.umang.gov.in" },
  { host: "india.gov.in", name: "National Portal of India", url: "https://www.india.gov.in" },
  { host: "nsdcindia.org", name: "NSDC (Skilling)", url: "https://nsdcindia.org", official: false },
  { host: "labour.gov.in", name: "Ministry of Labour & Employment", url: "https://labour.gov.in" },
  { host: "socialjustice.gov.in", name: "Ministry of Social Justice", url: "https://socialjustice.gov.in" },
  { host: "wcd.nic.in", name: "Ministry of Women & Child Development", url: "https://wcd.nic.in" },
];

const GOV_SUFFIXES = [".gov.in", ".nic.in", ".ac.in"];

export function isOfficialDomain(host: string): boolean {
  const h = (host || "").toLowerCase();
  return GOV_SUFFIXES.some((s) => h.endsWith(s)) || /mygov|niti|pib|india\.gov/.test(h);
}
