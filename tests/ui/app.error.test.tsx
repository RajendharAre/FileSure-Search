// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Error path: the dataset module reports a fatal problem. The app must show a clear
 * error with a retry control, not a blank page.
 */
vi.mock("../../src/data/companies", () => ({
  bundledLoad: {
    companies: [],
    issues: [],
    rowsRead: 0,
    fatalError: "CSV is missing required column(s): state",
  },
}));

import { App } from "../../src/App";

afterEach(() => cleanup());

describe("dataset error state", () => {
  it("shows the error message and a retry button", async () => {
    render(<App />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Company records could not be loaded" })).toBeTruthy();
    expect(screen.getByText(/missing required column/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
