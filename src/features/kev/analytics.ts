import type { KevVulnerability } from "../../api/kev";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface KevSummary {
  total: number;
  addedLast30Days: number;
  ransomwareKnown: number;
  vendors: number;
}

const toTime = (isoDate: string) => Date.parse(`${isoDate}T00:00:00Z`);

export function summarize(vulns: KevVulnerability[], today = new Date()): KevSummary {
  const since = today.getTime() - 30 * DAY_MS;
  return {
    total: vulns.length,
    addedLast30Days: vulns.filter((v) => toTime(v.dateAdded) >= since).length,
    ransomwareKnown: vulns.filter((v) => v.knownRansomwareCampaignUse).length,
    vendors: new Set(vulns.map((v) => v.vendorProject.toLowerCase())).size,
  };
}

export interface MonthCount {
  month: string; // YYYY-MM
  label: string; // "Nov 26"
  count: number;
}

/** Additions per calendar month (UTC) for the last `months` months, oldest first. */
export function additionsByMonth(vulns: KevVulnerability[], months = 12, today = new Date()): MonthCount[] {
  const buckets: MonthCount[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    buckets.push({
      month: d.toISOString().slice(0, 7),
      label: d.toLocaleString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
      count: 0,
    });
  }
  const index = new Map(buckets.map((b, i) => [b.month, i]));
  for (const v of vulns) {
    const i = index.get(v.dateAdded.slice(0, 7));
    if (i !== undefined) buckets[i]!.count++;
  }
  return buckets;
}

export interface NamedCount {
  name: string;
  count: number;
}

/** Counts values case-insensitively, keeping the first spelling seen. */
function topBy(values: string[], limit: number): NamedCount[] {
  const counts = new Map<string, NamedCount>();
  for (const value of values) {
    const key = value.toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { name: value, count: 1 });
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function topVendors(vulns: KevVulnerability[], limit = 10): NamedCount[] {
  return topBy(vulns.map((v) => v.vendorProject), limit);
}

export function topCwes(vulns: KevVulnerability[], limit = 8): NamedCount[] {
  return topBy(vulns.flatMap((v) => v.cwes), limit);
}

export function filterVulnerabilities(
  vulns: KevVulnerability[],
  { query = "", ransomwareOnly = false }: { query?: string; ransomwareOnly?: boolean },
): KevVulnerability[] {
  const q = query.trim().toLowerCase();
  return vulns.filter(
    (v) =>
      (!ransomwareOnly || v.knownRansomwareCampaignUse) &&
      (!q ||
        v.cveID.toLowerCase().includes(q) ||
        v.vendorProject.toLowerCase().includes(q) ||
        v.product.toLowerCase().includes(q) ||
        v.vulnerabilityName.toLowerCase().includes(q)),
  );
}
