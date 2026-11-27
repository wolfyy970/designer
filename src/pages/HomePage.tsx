import { useRef } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Maximize2,
  X,
} from "lucide-react";
import { Button } from "@ds/components/ui/button";
import { ThemeToggle } from "@ds/components/ui/theme-toggle";
import retroToolCanvasUrl from "../assets/retro-tool-canvas.webp";
import { useOpenRouterBudgetStatus } from "../hooks/useOpenRouterBudgetStatus";
import { appReleaseLabel } from "../lib/app-release";
import { formatOpenRouterResetAt } from "../lib/openrouter-budget-display";
import {
  EXPERIMENT_PERIOD_LABEL,
  EXPERIMENT_WRITE_UPS,
} from "../lib/experiment-writeups";
import "./home-page.css";

interface ValuePoint {
  heading: string;
  body: string;
}

const VALUE_POINTS: readonly ValuePoint[] = [
  {
    heading: "Place divergent bets",
    body: "Stop settling for the category average. See genuinely different ways to solve the same user problem before anyone picks a direction.",
  },
  {
    heading: "Test ideas while they're cheap",
    body: "Click through working prototypes for each bet instead of guessing from a pitch. Finding out an idea breaks takes minutes, not a sprint.",
  },
  {
    heading: "Keep every direction in view",
    body: "Run competing bets side by side and stack revisions as you go, so early exploration builds on itself instead of getting overwritten.",
  },
];

export default function HomePage() {
  const releaseLabel = appReleaseLabel();
  const { data: budgetStatus, isError } = useOpenRouterBudgetStatus();
  const lightboxRef = useRef<HTMLDialogElement | null>(null);

  const showStatus = budgetStatus?.status !== "not_configured";
  const isOutOfCredits = budgetStatus?.status === "out_of_credits";
  const showCreditWarning = showStatus && isOutOfCredits && !isError;

  const openLightbox = () => {
    lightboxRef.current?.showModal();
  };

  const closeLightbox = () => {
    lightboxRef.current?.close();
  };

  return (
    <div className="home-canvas-backdrop min-h-dvh bg-bg text-fg">
      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-6 sm:px-10 lg:px-16">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle py-5">
          <span className="font-logo text-lg font-medium tracking-tight text-fg">
            Designer
          </span>

          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            <a
              href="#write-ups"
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-fg-secondary transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Read the write-ups
            </a>
            <ThemeToggle className="rounded-md border border-border-subtle bg-surface-raised hover:border-border focus-visible:ring-offset-bg" />
            <Button asChild size="sm" className="focus-visible:ring-offset-bg">
              <Link to="/canvas">
                Open canvas
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </Button>
          </nav>
        </header>

        <main className="flex-1">
          {/* Hero */}
          <section className="home-reveal pt-10 pb-8 sm:pt-14 sm:pb-10">
            <p className="font-mono text-micro uppercase tracking-widest text-accent">
              {EXPERIMENT_PERIOD_LABEL} experiment
            </p>

            <h1 className="home-wordmark mt-3 font-logo font-medium text-fg text-balance">
              Designer
            </h1>

            <p className="home-thesis mt-5 max-w-[44ch] font-display font-medium text-fg text-balance">
              Coding agents stop at plausible UI.
              <br />
              Designer works through a UX process first.
            </p>

            <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-fg-secondary text-pretty">
              Give it a design problem and you get competing product directions,
              not five skins of the same default. Each direction becomes a
              clickable prototype so you can see what holds up early, while
              being wrong is still cheap.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-10 px-5 focus-visible:ring-offset-bg"
              >
                <Link to="/canvas">
                  Open canvas
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="secondary"
                size="lg"
                className="min-h-10 px-4 focus-visible:ring-offset-bg"
              >
                <a href="#write-ups">Read the write-ups</a>
              </Button>
              <span className="ml-1 font-mono text-nano uppercase tracking-wider text-fg-faint">
                Desktop only
              </span>
            </div>

            {showCreditWarning ? (
              <div
                role="status"
                className="mt-7 max-w-xl rounded-md border border-warning-border bg-warning-subtle px-4 py-3"
              >
                <div className="flex gap-3">
                  <AlertTriangle
                    size={17}
                    className="mt-0.5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <p className="text-sm leading-relaxed text-fg-secondary">
                    Out of credits. Runs resume{" "}
                    {formatOpenRouterResetAt(budgetStatus.resetAt)}.
                  </p>
                </div>
              </div>
            ) : null}
          </section>

          {/* Real June 2026 canvas run */}
          <section className="home-reveal home-reveal-delay-1 pb-12 sm:pb-16">
            <figure className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
              <div className="group relative">
                <img
                  src={retroToolCanvasUrl}
                  alt="Designer canvas from a June 4, 2026 run showing a sprint retrospective brief connected through the Incubator to three different product hypotheses (voice anonymization, a 3D sprint timeline, and async written deliberation) and three generated prototypes."
                  width={2000}
                  height={1025}
                  fetchPriority="high"
                  className="block aspect-[2000/1025] w-full bg-bg object-cover"
                />
                <button
                  type="button"
                  onClick={openLightbox}
                  aria-label="Inspect full-size canvas screenshot"
                  className="absolute right-3 bottom-3 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-floating px-2.5 py-1.5 font-mono text-nano text-fg shadow-sm transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Maximize2 size={12} aria-hidden="true" />
                  <span>Inspect run</span>
                </button>
              </div>
              <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-border-subtle px-4 py-3 text-xs leading-relaxed text-fg-muted sm:px-5">
                <span className="max-w-[78ch] text-pretty">
                  A real run from June 4, 2026. One sprint-retro brief split
                  into three distinct product bets (voice anonymization, a 3D
                  sprint timeline, and async written deliberation), each built
                  into a clickable prototype.
                </span>
                <span className="font-mono text-nano text-fg-faint">
                  Retro Tool · v0.3.211
                </span>
              </figcaption>
            </figure>
          </section>

          {/* Value points */}
          <section className="border-t border-border-subtle py-12 sm:py-14">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
              {VALUE_POINTS.map((point) => (
                <div key={point.heading} className="min-w-0">
                  <h2 className="font-display text-xl font-medium tracking-tight text-fg">
                    {point.heading}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-fg-muted text-pretty">
                    {point.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Substack write-ups */}
          <section
            id="write-ups"
            className="border-t border-border-subtle py-12 sm:py-16"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl font-medium tracking-tight text-fg sm:text-3xl">
                Experiment write-ups
              </h2>
              <span className="font-mono text-nano uppercase tracking-wider text-fg-faint">
                Published on Substack
              </span>
            </div>

            <div className="home-writeup-grid mt-7">
              {EXPERIMENT_WRITE_UPS.map((post) => (
                <a
                  key={post.id}
                  href={post.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="home-writeup-card group rounded-lg border border-border-subtle bg-surface-raised p-6 transition-colors hover:border-accent hover:bg-accent-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-micro uppercase tracking-wider text-accent">
                      {post.label}
                    </span>
                    <span className="font-mono text-nano text-fg-faint tabular-nums">
                      {post.publishedDate}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-medium leading-snug text-fg">
                    {post.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-fg-secondary text-pretty">
                    {post.blurb}
                  </p>

                  <div className="flex items-center justify-between border-t border-border-subtle pt-3.5 text-xs font-medium text-fg-muted transition-colors group-hover:text-fg">
                    <span>
                      Read on Substack
                      <span className="sr-only">
                        {" "}
                        : {post.subtitle} (opens in a new tab)
                      </span>
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="home-arrow-shift shrink-0 text-fg-faint group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              ))}
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t border-border-subtle py-8">
          <p className="max-w-[64ch] text-xs leading-relaxed text-fg-faint text-pretty">
            Built in {EXPERIMENT_PERIOD_LABEL} to test the UX engine, not to
            ship a polished UI. Expect rough edges; work saved in your browser
            may be lost.
          </p>
          {releaseLabel ? (
            <p
              className="font-mono text-nano leading-none text-fg-faint tabular-nums"
              aria-label={`Designer release ${releaseLabel}`}
            >
              {releaseLabel}
            </p>
          ) : null}
        </footer>
      </div>

      {/* Native modal lightbox for inspecting the real June 4 run */}
      <dialog
        ref={lightboxRef}
        aria-labelledby="canvas-lightbox-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeLightbox();
        }}
        className="home-lightbox"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border-subtle px-4 py-3">
          <h2
            id="canvas-lightbox-title"
            className="font-mono text-xs font-medium text-fg"
          >
            Retro Tool · June 4, 2026 canvas run
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            aria-label="Close full-size screenshot"
            onClick={closeLightbox}
          >
            <X size={15} aria-hidden="true" />
          </Button>
        </div>
        <div className="overflow-auto p-3 sm:p-4">
          <img
            src={retroToolCanvasUrl}
            alt="Full-size Designer canvas from the June 4, 2026 Retro Tool run."
            width={2000}
            height={1025}
            className="block h-auto max-h-[80dvh] w-full rounded object-contain"
          />
        </div>
      </dialog>
    </div>
  );
}
