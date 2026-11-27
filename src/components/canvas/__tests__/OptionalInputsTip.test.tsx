/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import OptionalInputsTip from '../OptionalInputsTip';
import {
  resetCanvasGuideCacheForTests,
  setCanvasGuideOpen,
} from '../canvas-guide-state';
import { NODE_TYPES } from '../../../constants/canvas';
import { GENERATION_STATUS } from '../../../constants/generation';
import {
  CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED_VALUE,
  STORAGE_KEYS,
} from '../../../lib/storage-keys';
import { useCanvasStore } from '../../../stores/canvas-store';
import { useGenerationStore } from '../../../stores/generation-store';
import { useSpecStore } from '../../../stores/spec-store';

function seedBaseNodes() {
  useCanvasStore.setState({
    nodes: [
      {
        id: 'brief-1',
        type: NODE_TYPES.DESIGN_BRIEF,
        position: { x: 0, y: 0 },
        data: {},
      },
      {
        id: 'inc-1',
        type: NODE_TYPES.INCUBATOR,
        position: { x: 400, y: 0 },
        data: {},
      },
    ],
    edges: [],
    pendingFocusNodeId: null,
  });
}

describe('OptionalInputsTip (Canvas Guide)', () => {
  beforeEach(() => {
    localStorage.clear();
    resetCanvasGuideCacheForTests();
    useSpecStore.getState().createNewCanvas();
    useGenerationStore.setState({ results: [] });
    seedBaseNodes();
  });

  afterEach(() => {
    cleanup();
  });

  it('starts on Design Brief (required) when the brief is empty and focuses the brief on click', () => {
    render(<OptionalInputsTip />);

    expect(screen.getByText('Start in Design Brief (required).')).not.toBeNull();
    expect(screen.getByText('Required')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Design Brief/i }));
    expect(useCanvasStore.getState().pendingFocusNodeId).toBe('brief-1');
  });

  it('advances to Incubator once the Design Brief has content', () => {
    useSpecStore.getState().updateSection('design-brief', 'A tool for async team retros.');

    render(<OptionalInputsTip />);

    expect(screen.getByText('Click Generate on the Incubator.')).not.toBeNull();
    expect(screen.queryByText('Required')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Incubator/i }));
    expect(useCanvasStore.getState().pendingFocusNodeId).toBe('inc-1');
  });

  it('advances to Prototype once a hypothesis node exists, then to complete once a preview exists', () => {
    useSpecStore.getState().updateSection('design-brief', 'A tool for async team retros.');
    useCanvasStore.setState({
      nodes: [
        ...useCanvasStore.getState().nodes,
        {
          id: 'hyp-1',
          type: NODE_TYPES.HYPOTHESIS,
          position: { x: 800, y: 0 },
          data: {},
        },
      ],
    });

    const { rerender } = render(<OptionalInputsTip />);
    expect(screen.getByText('Pick a hypothesis and click Design.')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Prototype/i }));
    expect(useCanvasStore.getState().pendingFocusNodeId).toBe('hyp-1');

    useGenerationStore.setState({
      results: [
        {
          id: 'res-1',
          strategyId: 'strat-1',
          providerId: 'openrouter',
          status: GENERATION_STATUS.COMPLETE,
          runId: 'run-1',
          runNumber: 1,
          metadata: { model: 'deepseek/deepseek-v4.1-flash' },
        },
      ],
    });

    rerender(<OptionalInputsTip />);
    expect(screen.getByText('Open a preview to test the prototype.')).not.toBeNull();
  });

  it('toggles the Required vs optional explanation panel', () => {
    render(<OptionalInputsTip />);

    const toggle = screen.getByRole('button', { name: /Required vs optional/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(/Required to start/i)).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/Required to start/i)).not.toBeNull();
    expect(screen.getByText(/Optional cards/i)).not.toBeNull();
  });

  it('persists dismissal in localStorage and reopens via setCanvasGuideOpen', () => {
    render(<OptionalInputsTip />);

    fireEvent.click(screen.getByRole('button', { name: /Dismiss canvas guide/i }));
    expect(localStorage.getItem(STORAGE_KEYS.CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED)).toBe(
      CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED_VALUE,
    );
    expect(screen.queryByLabelText('Canvas getting started guide')).toBeNull();

    act(() => {
      setCanvasGuideOpen(true);
    });
    expect(localStorage.getItem(STORAGE_KEYS.CANVAS_OPTIONAL_INPUTS_TIP_DISMISSED)).toBeNull();
    expect(screen.getByLabelText('Canvas getting started guide')).not.toBeNull();
  });
});
