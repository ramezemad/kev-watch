/**
 * Client for CISA's Known Exploited Vulnerabilities (KEV) catalog, served
 * from CISA's official GitHub mirror (CORS-enabled, no API key).
 *
 * The response is external input, so every record is validated before the
 * app uses it. Records that fail validation are dropped, not trusted.
 */
export const KEV_URL =
  "https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json";

const CVE_ID = /^CVE-\d{4}-\d{4,}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT = 2_000;

export interface KevVulnerability {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  dueDate: string;
  shortDescription: string;
  knownRansomwareCampaignUse: boolean;
  cwes: string[];
}

export interface KevCatalog {
  catalogVersion: string;
  dateReleased: string;
  vulnerabilities: KevVulnerability[];
  /** Records dropped because they failed validation. */
  rejected: number;
}

const text = (value: unknown): string | null =>
  typeof value === "string" ? value.slice(0, MAX_TEXT) : null;

export function parseVulnerability(raw: unknown): KevVulnerability | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;

  const cveID = text(r.cveID);
  const dateAdded = text(r.dateAdded);
  const dueDate = text(r.dueDate);
  const vendorProject = text(r.vendorProject);
  const product = text(r.product);
  const vulnerabilityName = text(r.vulnerabilityName);

  if (!cveID || !CVE_ID.test(cveID)) return null;
  if (!dateAdded || !ISO_DATE.test(dateAdded)) return null;
  if (!vendorProject || !product || !vulnerabilityName) return null;

  return {
    cveID,
    vendorProject,
    product,
    vulnerabilityName,
    dateAdded,
    dueDate: dueDate && ISO_DATE.test(dueDate) ? dueDate : "",
    shortDescription: text(r.shortDescription) ?? "",
    knownRansomwareCampaignUse: r.knownRansomwareCampaignUse === "Known",
    cwes: Array.isArray(r.cwes)
      ? r.cwes.filter((c): c is string => typeof c === "string" && /^CWE-\d+$/.test(c))
      : [],
  };
}

export function parseCatalog(raw: unknown): KevCatalog {
  if (
    typeof raw !== "object" ||
    raw === null ||
    !Array.isArray((raw as { vulnerabilities?: unknown }).vulnerabilities)
  ) {
    throw new Error("Unexpected KEV catalog format");
  }
  const r = raw as { catalogVersion?: unknown; dateReleased?: unknown; vulnerabilities: unknown[] };

  const vulnerabilities: KevVulnerability[] = [];
  for (const item of r.vulnerabilities) {
    const parsed = parseVulnerability(item);
    if (parsed) vulnerabilities.push(parsed);
  }
  vulnerabilities.sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));

  return {
    catalogVersion: text(r.catalogVersion) ?? "unknown",
    dateReleased: text(r.dateReleased) ?? "",
    vulnerabilities,
    rejected: r.vulnerabilities.length - vulnerabilities.length,
  };
}

export async function fetchKevCatalog(signal?: AbortSignal): Promise<KevCatalog> {
  const response = await fetch(KEV_URL, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error(`KEV catalog request failed (${response.status})`);
  return parseCatalog(await response.json());
}

/** NVD link built only from a validated CVE id, never from raw input. */
export function nvdUrl(cveID: string): string | null {
  return CVE_ID.test(cveID) ? `https://nvd.nist.gov/vuln/detail/${cveID}` : null;
}
