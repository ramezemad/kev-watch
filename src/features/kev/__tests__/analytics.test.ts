import { describe, expect, it } from "vitest";
import { additionsByMonth, filterVulnerabilities, summarize, topCwes, topVendors } from "../analytics";
import { vuln } from "../../../test/fixtures";

const today = new Date("2026-12-01T12:00:00Z");
const data = [
  vuln({ cveID: "CVE-2026-0001", vendorProject: "Acme", dateAdded: "2026-11-20", knownRansomwareCampaignUse: true }),
  vuln({ cveID: "CVE-2026-0002", vendorProject: "acme", dateAdded: "2026-10-01", cwes: ["CWE-78"] }),
  vuln({ cveID: "CVE-2025-0003", vendorProject: "Globex", product: "Router", dateAdded: "2025-01-15", cwes: ["CWE-78", "CWE-287"] }),
];

describe("summarize", () => {
  it("counts totals, recent additions, ransomware use and distinct vendors", () => {
    expect(summarize(data, today)).toEqual({ total: 3, addedLast30Days: 1, ransomwareKnown: 1, vendors: 2 });
  });
});

describe("additionsByMonth", () => {
  it("returns one bucket per month, oldest first, ignoring older data", () => {
    const months = additionsByMonth(data, 12, today);
    expect(months).toHaveLength(12);
    expect(months[0]!.month).toBe("2026-01");
    expect(months.at(-1)).toMatchObject({ month: "2026-12", count: 0 });
    expect(months.find((m) => m.month === "2026-11")!.count).toBe(1);
    expect(months.reduce((n, m) => n + m.count, 0)).toBe(2);
  });
});

describe("top lists", () => {
  it("ranks vendors and weaknesses by count, merging case variants", () => {
    expect(topVendors(data, 1)).toEqual([{ name: "Acme", count: 2 }]);
    expect(topCwes(data)).toEqual([
      { name: "CWE-287", count: 2 },
      { name: "CWE-78", count: 2 },
    ]);
  });
});

describe("filterVulnerabilities", () => {
  it("searches CVE, vendor and product case-insensitively", () => {
    expect(filterVulnerabilities(data, { query: "router" })).toHaveLength(1);
    expect(filterVulnerabilities(data, { query: "cve-2026" })).toHaveLength(2);
  });

  it("can show only ransomware-linked entries", () => {
    expect(filterVulnerabilities(data, { ransomwareOnly: true }).map((v) => v.cveID)).toEqual(["CVE-2026-0001"]);
  });
});
