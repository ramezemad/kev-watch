import type { KevVulnerability } from "../api/kev";

export function vuln(overrides: Partial<KevVulnerability> = {}): KevVulnerability {
  return {
    cveID: "CVE-2026-0001",
    vendorProject: "Acme",
    product: "Gateway",
    vulnerabilityName: "Acme Gateway Authentication Bypass",
    dateAdded: "2026-11-20",
    dueDate: "2026-12-11",
    shortDescription: "An authentication bypass.",
    knownRansomwareCampaignUse: false,
    cwes: ["CWE-287"],
    ...overrides,
  };
}
