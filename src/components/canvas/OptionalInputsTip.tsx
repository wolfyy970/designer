import { useId, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { RF_INTERACTIVE } from '../../constants/canvas';
import { useCanvasStore } from '../../stores/canvas-store';
import { useGenerationStore } from '../../stores/generation-store';
import { useSpecStore } from '../../stores/spec-store';
import {
  deriveCanvasGuideProgress,
  setCanvasGuideOpen,
  useCanvasGuideOpen,
  type CanvasGuideStep,
} from './canvas-guide-state';

function StepIndicator({ step }: { step: CanvasGuideStep }) {
  if (step.status === 'done') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success"
      >
        <Check size={10} strokeWidth={2.5} />
      </span>
    );
  }
  if (step.status === 'active') {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-accent text-nano font-mono font-medium text-accent-contrast"
      >
        {step.number}
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border text-nano font-mono text-fg-faint"
    >
      {step.number}
    </span>
  );
}

export default function OptionalInputsTip() {
  const isOpen = useCanvasGuideOpen();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsId = useId();

  const briefText = useSpecStore((s) => s.spec.sections['design-brief']?.content ?? '');
  const briefImagesCount = useSpecStore(
    (s) => s.spec.sections['design-brief']?.images.length ?? 0,
  );
  const nodes = useCanvasStore((s) => s.nodes);
  const requestNodeFocus = useCanvasStore((s) => s.requestNodeFocus);
  const results = useGenerationStore((s) => s.results);

  const progress = useMemo(
    () =>
      deriveCanvasGuideProgress({
        briefText,
        briefImagesCount,
        nodes,
        results,
      }),
    [briefText, briefImagesCount, nodes, results],
  );

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Canvas getting started guide"
      onPointerDown={(e) => e.stopPropagation()}
      className={`${RF_INTERACTIVE} pointer-events-auto absolute bottom-3 left-3 right-3 z-20 rounded-lg border border-border bg-surface-floating px-3.5 py-3 shadow-lg backdrop-blur-md sm:left-1/2 sm:right-auto sm:w-[min(calc(100%-22rem),38rem)] sm:min-w-[26rem] sm:-translate-x-1/2`}
    >
      {/* Top row: 3-step live flow rail + dismiss */}
      <div className="flex items-center justify-between gap-2">
        <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {progress.steps.map((step, idx) => {
            const clickable = step.targetNodeId !== null;
            const pillClass =
              step.status === 'done'
                ? 'border-success-border-muted bg-success-subtle text-fg'
                : step.status === 'active'
                  ? 'border-accent bg-accent-surface text-fg'
                  : 'border-border-subtle bg-surface-raised text-fg-muted';

            return (
              <li key={step.id} className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => {
                    if (step.targetNodeId) requestNodeFocus(step.targetNodeId);
                  }}
                  title={clickable ? `Focus ${step.label} on canvas` : undefined}
                  className={`${RF_INTERACTIVE} inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-micro font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${pillClass} ${
                    clickable ? 'cursor-pointer hover:border-accent' : 'cursor-default opacity-80'
                  }`}
                >
                  <StepIndicator step={step} />
                  <span>{step.label}</span>
                  {step.required && step.status !== 'done' ? (
                    <span className="font-mono text-badge uppercase tracking-wider text-fg-muted">
                      Required
                    </span>
                  ) : null}
                </button>
                {idx < progress.steps.length - 1 ? (
                  <span aria-hidden="true" className="text-micro text-fg-faint">
                    →
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={() => setCanvasGuideOpen(false)}
          className={`${RF_INTERACTIVE} inline-flex size-6 shrink-0 items-center justify-center rounded text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
          aria-label="Dismiss canvas guide"
          title="Hide guide (reopen from toolbar ?)"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Contextual next step + disclosure toggle */}
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
        <p className="min-w-0 flex-1 text-xs leading-snug text-fg-secondary">
          <span className="font-medium text-fg">{progress.headline}</span> {progress.detail}
        </p>

        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          onClick={() => setDetailsOpen((open) => !open)}
          className={`${RF_INTERACTIVE} inline-flex min-h-6 shrink-0 cursor-pointer items-center gap-1 rounded px-2 py-1 font-mono text-nano text-accent transition-colors hover:bg-accent-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
        >
          <span>Required vs optional</span>
          {detailsOpen ? (
            <ChevronDown size={12} aria-hidden="true" />
          ) : (
            <ChevronUp size={12} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable required vs optional reference */}
      {detailsOpen ? (
        <div
          id={detailsId}
          className="mt-2.5 grid grid-cols-1 gap-2 border-t border-border-subtle pt-2.5 sm:grid-cols-2"
        >
          <div className="rounded-md border border-border-subtle border-l-2 border-l-accent bg-surface-raised px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block size-2 rounded-full bg-accent"
              />
              <span className="font-mono text-badge uppercase tracking-wider text-fg">
                Required to start
              </span>
            </div>
            <p className="mt-1 text-micro leading-relaxed text-fg-muted">
              <span className="font-medium text-fg-secondary">Design Brief</span> is the only
              required card. Once filled, the Incubator unlocks.
            </p>
          </div>

          <div className="rounded-md border border-dashed border-border bg-surface-nested px-2.5 py-2">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block size-2 rounded-full border border-fg-muted"
              />
              <span className="font-mono text-badge uppercase tracking-wider text-fg">
                Optional cards
              </span>
            </div>
            <p className="mt-1 text-micro leading-relaxed text-fg-muted">
              Add <span className="font-medium text-fg-secondary">Research, Objectives, or Constraints</span>{' '}
              when you have real context or limits. Leaving them blank gives the Incubator more room
              to diverge. <span className="font-medium text-fg-secondary">Design System</span>{' '}
              applies only when building prototypes.
            </p>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
