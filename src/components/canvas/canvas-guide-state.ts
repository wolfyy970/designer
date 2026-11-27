import { useSyncExternalStore } from 'react';
import { NODE_TYPES } from '../../constants/canvas';
import { GENERATION_STATUS } from '../../constants/generation';
import {
  CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED_VALUE,
  STORAGE_KEYS,
} from '../../lib/storage-keys';
import type { GenerationResult } from '../../types/provider';
import type { WorkspaceNode } from '../../types/workspace-graph';

export type GuideStepId = 'brief' | 'incubate' | 'design';
export type GuideStepStatus = 'done' | 'active' | 'upcoming';

export interface CanvasGuideStep {
  id: GuideStepId;
  number: string;
  label: string;
  required: boolean;
  status: GuideStepStatus;
  targetNodeId: string | null;
}

export interface CanvasGuideProgress {
  steps: readonly CanvasGuideStep[];
  activeStepId: GuideStepId | 'complete';
  headline: string;
  detail: string;
}

export function deriveCanvasGuideProgress(input: {
  briefText: string;
  briefImagesCount: number;
  nodes: readonly WorkspaceNode[];
  results: readonly GenerationResult[];
}): CanvasGuideProgress {
  const briefFilled = input.briefText.trim().length > 0 || input.briefImagesCount > 0;

  const briefNode = input.nodes.find((n) => n.type === NODE_TYPES.DESIGN_BRIEF) ?? null;
  const incubatorNode = input.nodes.find((n) => n.type === NODE_TYPES.INCUBATOR) ?? null;
  const hypothesisNode = input.nodes.find((n) => n.type === NODE_TYPES.HYPOTHESIS) ?? null;
  const previewNode = input.nodes.find((n) => n.type === NODE_TYPES.PREVIEW) ?? null;

  const hasHypotheses = hypothesisNode !== null;
  const hasPrototype =
    previewNode !== null ||
    input.results.some(
      (r) =>
        r.status === GENERATION_STATUS.COMPLETE || r.status === GENERATION_STATUS.GENERATING,
    );

  const briefStatus: GuideStepStatus = briefFilled ? 'done' : 'active';
  const incubateStatus: GuideStepStatus = hasHypotheses
    ? 'done'
    : briefFilled
      ? 'active'
      : 'upcoming';
  const designStatus: GuideStepStatus = hasPrototype
    ? 'done'
    : hasHypotheses
      ? 'active'
      : 'upcoming';

  const activeStepId: GuideStepId | 'complete' = !briefFilled
    ? 'brief'
    : !hasHypotheses
      ? 'incubate'
      : !hasPrototype
        ? 'design'
        : 'complete';

  const copyByStage: Record<GuideStepId | 'complete', { headline: string; detail: string }> = {
    brief: {
      headline: 'Start in Design Brief (required).',
      detail:
        'Describe the user problem, not a screen layout. Dashed cards and Design System are optional.',
    },
    incubate: {
      headline: 'Click Generate on the Incubator.',
      detail:
        'Turns your brief into competing product directions instead of variations of one default.',
    },
    design: {
      headline: 'Pick a hypothesis and click Design.',
      detail:
        'Builds a clickable prototype for that direction so you can see what holds up early.',
    },
    complete: {
      headline: 'Open a preview to test the prototype.',
      detail:
        'You can run another hypothesis to compare, or connect a strong preview back into the Incubator.',
    },
  };

  return {
    steps: [
      {
        id: 'brief',
        number: '1',
        label: 'Design Brief',
        required: true,
        status: briefStatus,
        targetNodeId: briefNode?.id ?? null,
      },
      {
        id: 'incubate',
        number: '2',
        label: 'Incubator',
        required: false,
        status: incubateStatus,
        targetNodeId: incubatorNode?.id ?? null,
      },
      {
        id: 'design',
        number: '3',
        label: 'Prototype',
        required: false,
        status: designStatus,
        targetNodeId: previewNode?.id ?? hypothesisNode?.id ?? null,
      },
    ],
    activeStepId,
    ...copyByStage[activeStepId],
  };
}

// ── Shared visibility store (syncs bottom guide dock & toolbar toggle) ─────

const listeners = new Set<() => void>();

function readGuideOpen(): boolean {
  if (typeof localStorage === 'undefined') return true;
  try {
    return (
      localStorage.getItem(STORAGE_KEYS.CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED) !==
      CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED_VALUE
    );
  } catch {
    return true;
  }
}

let cachedOpen: boolean | null = null;

function getSnapshot(): boolean {
  if (cachedOpen === null) {
    cachedOpen = readGuideOpen();
  }
  return cachedOpen;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setCanvasGuideOpen(open: boolean): void {
  cachedOpen = open;
  if (typeof localStorage !== 'undefined') {
    try {
      if (open) {
        localStorage.removeItem(STORAGE_KEYS.CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED);
      } else {
        localStorage.setItem(
          STORAGE_KEYS.CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED,
          CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED_VALUE,
        );
      }
    } catch {
      /* ignore quota / private mode */
    }
  }
  for (const listener of listeners) listener();
}

export function toggleCanvasGuideOpen(): void {
  setCanvasGuideOpen(!getSnapshot());
}

/** @internal Reset in-memory cache between unit tests. */
export function resetCanvasGuideCacheForTests(): void {
  cachedOpen = null;
}

export function useCanvasGuideOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
