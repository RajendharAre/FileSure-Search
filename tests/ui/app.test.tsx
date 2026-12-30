// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";

/**
 * Integration tests: the whole app, rendered in a browser-like environment, driven
 * through the same controls a user would use. They check what appears on screen, so
 * they also cover the wiring between the search engine and the interface.
 */

async function renderReady() {
  render(<App />);
  // The dataset loads asynchronously; wait until the search box is available.
  return await screen.findByRole("searchbox");
}

const input = () => screen.getByRole("searchbox") as HTMLInputElement;

function type(value: string) {
  fireEvent.change(input(), { target: { value } });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("loading and empty state", () => {
  it("shows a loading state first, then the example-led empty state", async () => {
    render(<App />);
    expect(screen.getByTestId("loading")).toBeTruthy();
    await renderReadyAfterLoading();
    expect(screen.getByText(/Find the right company, even from an incomplete name/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Aarohan Steels Pvt Ltd/ })).toBeTruthy();
  });

  it("fills the search box when an example is clicked, and shows its results", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: /Quilon Agro/ }));
    expect(input().value).toBe("Quilon Agro");
    expect(await screen.findByText(/companies? found/)).toBeTruthy();
    expect(screen.getByText("U91543WB1991PTC100411")).toBeTruthy();
  });
});

async function renderReadyAfterLoading() {
  await waitFor(() => expect(screen.queryByTestId("loading")).toBeNull());
}

describe("search results", () => {
  it("shows a card with CIN, state, incorporation date, capital and an explanation", async () => {
    await renderReady();
    type("Harbourly Electricals Pvt Ltd");
    const card = await screen.findByRole("article", { name: /Harbourly Electricals Private Limited/ });
    expect(within(card).getByText("U78609RJ2019PTC145210")).toBeTruthy();
    expect(within(card).getByText("Rajasthan")).toBeTruthy();
    expect(within(card).getByText("22 Sept 2019")).toBeTruthy();
    expect(within(card).getByText(/^₹[\d,]+$/)).toBeTruthy();
    expect(within(card).getByText("Matched current name")).toBeTruthy();
  });

  it("shows the typo correction in the explanation", async () => {
    await renderReady();
    type("Quilon Agro");
    // Two companies have this exact name (West Bengal and Delhi), so both cards are checked.
    const cards = await screen.findAllByRole("article", { name: /Quillon Agro India Private Limited/ });
    expect(cards).toHaveLength(2);
    for (const card of cards) {
      expect(within(card).getByText(/Typo-tolerant match: "quilon" matched "quillon"/)).toBeTruthy();
    }
  });

  it("shows the former name on the card and explains a former-name match", async () => {
    await renderReady();
    type("Parvatiya Logistics Pvt Ltd");
    const card = await screen.findByRole("article", { name: /Aarohan Steels Private Limited/ });
    expect(within(card).getByText(/Matched former name: Parvatiya Logistics Pvt Ltd/)).toBeTruthy();
  });

  it("warns when several companies share a name and state, and shows each CIN", async () => {
    await renderReady();
    type("Kaveriya Trading Private Limited");
    // Two same-name, same-state pairs exist: Karnataka (1985 and 2024) and Maharashtra (2011 and 2019).
    // Each of the four cards shows the warning, so four warnings are expected.
    const warnings = await screen.findAllByText(/companies share this name and state/);
    expect(warnings).toHaveLength(4);
    expect(screen.getByText("U50182KA1985PTC129592")).toBeTruthy();
    expect(screen.getByText("U80190KA2024PTC165760")).toBeTruthy();
  });

  it("returns a single result for a full CIN", async () => {
    await renderReady();
    type("U80190KA2024PTC165760");
    expect(await screen.findByText(/1 company found/)).toBeTruthy();
  });
});

describe("filters", () => {
  it("narrows results by status and shows the filtered count", async () => {
    await renderReady();
    type("Aarohan");
    await screen.findByText(/companies found/);
    fireEvent.change(screen.getByLabelText("Company status"), { target: { value: "Amalgamated" } });
    const articles = screen.getAllByRole("article");
    expect(articles.length).toBeGreaterThan(0);
    for (const article of articles) {
      expect(within(article).getByText("Amalgamated")).toBeTruthy();
    }
    expect(screen.getByText(/with the selected filters/)).toBeTruthy();
  });

  it("offers to clear filters when they hide every match, and clearing restores the results", async () => {
    await renderReady();
    type("Aarohan");
    await screen.findByText(/companies found/);
    fireEvent.change(screen.getByLabelText("State"), { target: { value: "Telangana" } });
    fireEvent.change(screen.getByLabelText("Company status"), { target: { value: "Active" } });
    expect(await screen.findByRole("heading", { name: "No companies match these filters" })).toBeTruthy();
    expect(screen.getByText(/match your search without the filters/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText(/companies found/)).toBeTruthy();
    expect((screen.getByLabelText("State") as HTMLSelectElement).value).toBe("");
  });
});

describe("no results, invalid input and long input", () => {
  it("shows helpful suggestions when nothing matches", async () => {
    await renderReady();
    type("Zorbex Solar Limited");
    expect(await screen.findByRole("heading", { name: /No companies match “Zorbex Solar Limited”/ })).toBeTruthy();
    expect(screen.getByText(/Search the former name/)).toBeTruthy();
    expect(screen.getByText(/Search by CIN/)).toBeTruthy();
  });

  it("explains an input made only of symbols", async () => {
    await renderReady();
    type("!!!");
    expect(await screen.findByText(/Symbols on their own cannot be searched/)).toBeTruthy();
    expect(input().getAttribute("aria-invalid")).toBe("true");
  });

  it("explains that a legal suffix alone is too generic", async () => {
    await renderReady();
    type("Pvt Ltd");
    expect(await screen.findByText(/matches too many companies/)).toBeTruthy();
  });

  it("limits how much text the search box accepts", async () => {
    await renderReady();
    expect(input().maxLength).toBe(500);
  });
});

describe("copy CIN", () => {
  it("copies the CIN to the clipboard and confirms it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await renderReady();
    type("U63241");
    const card = await screen.findByRole("article", { name: /Chandika Textiles/ });
    fireEvent.click(within(card).getByRole("button", { name: "Copy CIN" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("U63241UP2023PTC100000"));
    expect(await within(card).findByText("Copied")).toBeTruthy();
  });
});
