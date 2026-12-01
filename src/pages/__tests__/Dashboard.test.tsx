import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import Dashboard from "../Dashboard";
import { renderWithProviders } from "../../test/utils";
import { vuln } from "../../test/fixtures";
import { fetchKevCatalog, type KevCatalog } from "../../api/kev";

vi.mock("../../api/kev", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../api/kev")>()),
  fetchKevCatalog: vi.fn(),
}));

const catalog = (vulnerabilities = [vuln()]): KevCatalog => ({
  catalogVersion: "2026.11.30",
  dateReleased: "2026-11-30T00:00:00Z",
  vulnerabilities,
  rejected: 0,
});

describe("Dashboard", () => {
  beforeEach(() => {
    vi.mocked(fetchKevCatalog).mockReset();
  });

  it("shows a loader while fetching", () => {
    vi.mocked(fetchKevCatalog).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<Dashboard />, { user: "ramez" });
    expect(screen.getByRole("status")).toHaveTextContent(/loading the kev catalog/i);
  });

  it("renders summary, charts and a table of recent entries", async () => {
    vi.mocked(fetchKevCatalog).mockResolvedValue(
      catalog([
        vuln({ cveID: "CVE-2026-0001", knownRansomwareCampaignUse: true }),
        vuln({ cveID: "CVE-2026-0002", vendorProject: "Globex" }),
      ]),
    );
    renderWithProviders(<Dashboard />, { user: "ramez" });

    expect(await screen.findByText(/Welcome, ramez/)).toBeInTheDocument();
    expect(screen.getByText("Total in catalog")).toBeInTheDocument();
    expect(screen.getByText("Added per month")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "CVE-2026-0001" });
    expect(link).toHaveAttribute("href", "https://nvd.nist.gov/vuln/detail/CVE-2026-0001");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("filters the table by search and ransomware use", async () => {
    vi.mocked(fetchKevCatalog).mockResolvedValue(
      catalog([
        vuln({ cveID: "CVE-2026-0001", knownRansomwareCampaignUse: true }),
        vuln({ cveID: "CVE-2026-0002", vendorProject: "Globex" }),
      ]),
    );
    renderWithProviders(<Dashboard />, { user: "ramez" });
    await screen.findByText(/Welcome, ramez/);

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "globex" } });
    expect(screen.queryByRole("link", { name: "CVE-2026-0001" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CVE-2026-0002" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.click(screen.getByLabelText("Ransomware only"));
    expect(screen.queryByRole("link", { name: "CVE-2026-0002" })).not.toBeInTheDocument();
  });

  it("renders catalog text as text, not HTML", async () => {
    vi.mocked(fetchKevCatalog).mockResolvedValue(
      catalog([vuln({ vulnerabilityName: '<img src=x onerror="alert(1)">' })]),
    );
    const { container } = renderWithProviders(<Dashboard />, { user: "ramez" });
    expect(await screen.findByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(container.querySelector("img[onerror]")).toBeNull();
  });

  it("shows an error with a retry button", async () => {
    vi.mocked(fetchKevCatalog).mockRejectedValueOnce(new Error("network down"));
    vi.mocked(fetchKevCatalog).mockResolvedValueOnce(catalog());
    renderWithProviders(<Dashboard />, { user: "ramez" });

    expect(await screen.findByRole("alert")).toHaveTextContent("network down");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Total in catalog")).toBeInTheDocument();
    expect(fetchKevCatalog).toHaveBeenCalledTimes(2);
  });

  it("shows an empty state", async () => {
    vi.mocked(fetchKevCatalog).mockResolvedValue(catalog([]));
    renderWithProviders(<Dashboard />, { user: "ramez" });
    expect(await screen.findByText("No vulnerabilities in the catalog.")).toBeInTheDocument();
  });
});
