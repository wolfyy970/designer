/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OpenRouterBudgetStatusResponse } from "../../api/response-schemas";
import { appReleaseLabel } from "../../lib/app-release";
import HomePage from "../HomePage";

const mocks = vi.hoisted(
  (): {
    budgetStatus: {
      data: OpenRouterBudgetStatusResponse | undefined;
      isError: boolean;
    };
  } => ({
    budgetStatus: {
      data: {
        status: "available",
        checkedAt: "2026-04-29T15:30:00.000Z",
        message: "OpenRouter credits are available.",
      },
      isError: false,
    },
  }),
);

vi.mock("../../hooks/useOpenRouterBudgetStatus", () => ({
  useOpenRouterBudgetStatus: () => mocks.budgetStatus,
}));

describe("HomePage", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove("dark");
    localStorage.clear();
    mocks.budgetStatus = {
      data: {
        status: "available",
        checkedAt: "2026-04-29T15:30:00.000Z",
        message: "OpenRouter credits are available.",
      },
      isError: false,
    };
  });

  it("renders the Designer introduction, value points, release stamp, and canvas links", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Designer" }),
    ).not.toBeNull();
    expect(
      screen.getByLabelText(`Designer release ${appReleaseLabel()}`),
    ).not.toBeNull();
    expect(screen.getByText(appReleaseLabel())).not.toBeNull();
    expect(
      screen.getByText(/Coding agents stop at plausible UI\./i),
    ).not.toBeNull();
    expect(
      screen.getByText(/Designer works through a UX process first\./i),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Place divergent bets" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Test ideas while they're cheap" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "Keep every direction in view" }),
    ).not.toBeNull();
    expect(screen.getByText(/Expect rough edges/i)).not.toBeNull();
    expect(screen.getByText(/may be lost/i)).not.toBeNull();
    expect(screen.getByText(/Desktop only/i)).not.toBeNull();

    const canvasLinks = screen.getAllByRole("link", { name: /try designer/i });
    expect(canvasLinks).toHaveLength(1);
    expect(canvasLinks[0]?.getAttribute("href")).toBe("/canvas");
    expect(screen.getAllByRole("link", { name: /read the write-ups/i })).toHaveLength(1);
  });

  it("shows the real June 4 canvas run screenshot and opens the lightbox", () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    const close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const img = screen.getByAltText(/June 4, 2026 run/i);
    expect(img.getAttribute("fetchpriority")).toBe("high");

    fireEvent.click(
      screen.getByRole("button", { name: /Inspect full-size canvas screenshot/i }),
    );
    expect(showModal).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: /Close full-size screenshot/i }),
    );
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("links to both Substack write-ups safely in a new tab", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "Experiment write-ups" }),
    ).not.toBeNull();

    const partOne = screen.getByRole("link", { name: /Part 1/i });
    const partTwo = screen.getByRole("link", { name: /Part 2/i });

    expect(partOne.getAttribute("href")).toBe(
      "https://kcwolfy.substack.com/p/the-designer-experiment-part-1?r=mxsut",
    );
    expect(partTwo.getAttribute("href")).toBe(
      "https://kcwolfy.substack.com/p/the-designer-experiment-part-two?r=mxsut",
    );

    for (const link of [partOne, partTwo]) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("rel")).toContain("noreferrer");
    }
  });

  it("states plainly when the experiment ran without repeating a separate scope block", () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/June 2026 experiment/i)).not.toBeNull();
    expect(
      screen.getByText(/Built in June 2026 to test the UX engine/i),
    ).not.toBeNull();
  });

  it("toggles between dark and light theme", async () => {
    document.documentElement.classList.add("dark");
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole("button", {
      name: /Switch to light mode/i,
    });
    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("light");

    fireEvent.click(
      await screen.findByRole("button", { name: /Switch to dark mode/i }),
    );
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("shows OpenRouter daily credit exhaustion without exposing remaining budget", () => {
    mocks.budgetStatus = {
      data: {
        status: "out_of_credits",
        checkedAt: "2026-04-29T15:30:00.000Z",
        message: "OpenRouter credits are exhausted.",
        limitRemaining: 0,
        resetAt: "2026-04-30T00:00:00.000Z",
      },
      isError: false,
    };

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Out of credits/).textContent).toContain("UTC");
    expect(screen.queryByText("0")).toBeNull();
  });

  it("keeps rendering when OpenRouter status is unavailable", () => {
    mocks.budgetStatus = {
      data: undefined,
      isError: true,
    };

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Designer" })).not.toBeNull();
    expect(screen.queryByText("Status temporarily unavailable.")).toBeNull();
  });
});
