import { afterEach, describe, expect, it, vi } from "vitest";
import { KEV_URL, fetchKevCatalog, nvdUrl, parseCatalog, parseVulnerability } from "../kev";

const raw = {
  cveID: "CVE-2026-12345",
  vendorProject: "Acme",
  product: "Gateway",
  vulnerabilityName: "Acme Gateway RCE",
  dateAdded: "2026-11-30",
  dueDate: "2026-12-21",
  shortDescription: "Remote code execution.",
  knownRansomwareCampaignUse: "Known",
  cwes: ["CWE-78", "<script>"],
};

describe("parseVulnerability", () => {
  it("maps a valid record", () => {
    const v = parseVulnerability(raw)!;
    expect(v.cveID).toBe("CVE-2026-12345");
    expect(v.knownRansomwareCampaignUse).toBe(true);
    expect(v.cwes).toEqual(["CWE-78"]);
  });

  it("rejects records with a malformed CVE id or date", () => {
    expect(parseVulnerability({ ...raw, cveID: "javascript:alert(1)" })).toBeNull();
    expect(parseVulnerability({ ...raw, dateAdded: "yesterday" })).toBeNull();
    expect(parseVulnerability({ ...raw, vendorProject: 42 })).toBeNull();
    expect(parseVulnerability(null)).toBeNull();
  });

  it("caps very long text fields", () => {
    const v = parseVulnerability({ ...raw, shortDescription: "x".repeat(10_000) })!;
    expect(v.shortDescription.length).toBe(2_000);
  });
});

describe("parseCatalog", () => {
  it("drops invalid records, counts them and sorts newest first", () => {
    const catalog = parseCatalog({
      catalogVersion: "2026.11.30",
      vulnerabilities: [{ ...raw, cveID: "CVE-2020-0001", dateAdded: "2020-01-01" }, raw, { bad: true }],
    });
    expect(catalog.vulnerabilities.map((v) => v.cveID)).toEqual(["CVE-2026-12345", "CVE-2020-0001"]);
    expect(catalog.rejected).toBe(1);
  });

  it("throws on an unexpected shape", () => {
    expect(() => parseCatalog({ data: [] })).toThrow(/unexpected/i);
  });
});

describe("fetchKevCatalog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("requests the catalog without credentials", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ vulnerabilities: [raw] })),
    );
    vi.stubGlobal("fetch", fetchMock);
    const catalog = await fetchKevCatalog();
    expect(catalog.vulnerabilities).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(KEV_URL, expect.objectContaining({ credentials: "omit" }));
  });

  it("throws on an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 503 })));
    await expect(fetchKevCatalog()).rejects.toThrow("503");
  });
});

describe("nvdUrl", () => {
  it("only builds links from valid CVE ids", () => {
    expect(nvdUrl("CVE-2026-12345")).toBe("https://nvd.nist.gov/vuln/detail/CVE-2026-12345");
    expect(nvdUrl("CVE-2026-1/../../evil")).toBeNull();
  });
});
