/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VariantPreviewOverlay from '../VariantPreviewOverlay';
import { useCanvasStore } from '../../../stores/canvas-store';
import { useGenerationStore } from '../../../stores/generation-store';
import { useIncubatorStore } from '../../../stores/incubator-store';
import { useWorkspaceDomainStore } from '../../../stores/workspace-domain-store';
import { GENERATION_STATUS } from '../../../constants/generation';
import { NODE_TYPES } from '../../../constants/canvas';
import type { GenerationResult } from '../../../types/provider';
import type { WorkspaceNode } from '../../../types/workspace-graph';

const mocks = vi.hoisted(() => ({
  appConfig: { autoImprove: false },
  codeById: new Map<string, string>(),
  filesById: new Map<string, Record<string, string>>(),
}));

vi.mock('../../../hooks/useAppConfig', () => ({
  useAppConfig: () => ({ data: mocks.appConfig }),
}));

vi.mock('../../../hooks/useResultCode', () => ({
  useResultCode: (id?: string) => ({
    code: id ? mocks.codeById.get(id) : undefined,
    isLoading: false,
  }),
}));

vi.mock('../../../hooks/useResultFiles', () => ({
  useResultFiles: (id?: string) => ({
    files: id ? mocks.filesById.get(id) : undefined,
    isLoading: false,
  }),
}));

vi.mock('../variant-run', () => ({
  ArtifactPreviewFrame: ({ title }: { title: string }) => (
    <div data-testid="artifact-preview-frame">{title}</div>
  ),
}));

function makePreviewNode(id: string, strategyId: string, x: number, pinnedRunId?: string): WorkspaceNode {
  return {
    id,
    type: NODE_TYPES.PREVIEW,
    position: { x, y: 0 },
    data: { strategyId, ...(pinnedRunId ? { pinnedRunId } : {}) },
  };
}

function makeResult(
  id: string,
  strategyId: string,
  runNumber: number,
  runId = `run-${runNumber}`,
): GenerationResult {
  return {
    id,
    strategyId,
    providerId: 'openrouter',
    status: GENERATION_STATUS.COMPLETE,
    runId,
    runNumber,
    metadata: {
      model: 'deepseek/deepseek-v4.1-flash',
      durationMs: 4200,
      tokensUsed: 1200,
    },
  };
}

describe('VariantPreviewOverlay', () => {
  beforeEach(() => {
    mocks.appConfig = { autoImprove: false };
    mocks.codeById.clear();
    mocks.filesById.clear();

    useCanvasStore.setState({
      nodes: [],
      edges: [],
      expandedPreviewId: null,
    });
    useGenerationStore.setState({
      results: [],
      selectedVersions: {},
      userBestOverrides: {},
    });
    useIncubatorStore.setState({
      incubationPlans: {
        'inc-1': {
          id: 'plan-1',
          specId: 'spec-1',
          dimensions: [],
          hypotheses: [
            {
              id: 'strat-1',
              name: 'Voice Anonymization',
              hypothesis: 'Mask voices during retro',
              rationale: 'Safety',
              measurements: 'Participation',
              dimensionValues: {},
            },
            {
              id: 'strat-2',
              name: 'Async Deliberation',
              hypothesis: 'Write before meeting',
              rationale: 'Clarity',
              measurements: 'Depth',
              dimensionValues: {},
            },
          ],
          generatedAt: '2026-06-04T00:00:00.000Z',
          incubatorModel: 'deepseek/deepseek-v4.1-flash',
        },
      },
    });
    useWorkspaceDomainStore.setState({
      previewSlots: {},
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when no preview is expanded', () => {
    const { container } = render(<VariantPreviewOverlay />);
    expect(container.firstChild).toBeNull();
  });

  it('displays strategy title, metadata, and multi-file frame when expanded, and closes on Escape', () => {
    const r1 = makeResult('res-1', 'strat-1', 1);
    mocks.filesById.set('res-1', { 'index.html': '<h1>Hi</h1>' });
    useCanvasStore.setState({
      nodes: [makePreviewNode('prev-1', 'strat-1', 0)],
      expandedPreviewId: 'prev-1',
    });
    useGenerationStore.setState({ results: [r1] });

    render(<VariantPreviewOverlay />);

    expect(screen.getByRole('heading', { name: 'Voice Anonymization' })).not.toBeNull();
    expect(screen.getByText(/deepseek\/deepseek-v4\.1-flash/)).not.toBeNull();
    expect(screen.getByText(/4\.2s/)).not.toBeNull();
    expect(screen.getByTestId('artifact-preview-frame').textContent).toBe(
      'Preview: Voice Anonymization',
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useCanvasStore.getState().expandedPreviewId).toBeNull();
  });

  it('steps sibling previews on ArrowRight/ArrowLeft and ignores modifier combos', () => {
    const r1 = makeResult('res-1', 'strat-1', 1);
    const r2 = makeResult('res-2', 'strat-2', 1);
    mocks.filesById.set('res-1', { 'index.html': '<h1>One</h1>' });
    mocks.filesById.set('res-2', { 'index.html': '<h1>Two</h1>' });

    useCanvasStore.setState({
      nodes: [
        makePreviewNode('prev-1', 'strat-1', 0),
        makePreviewNode('prev-2', 'strat-2', 400),
      ],
      expandedPreviewId: 'prev-1',
    });
    useGenerationStore.setState({ results: [r1, r2] });

    render(<VariantPreviewOverlay />);
    expect(screen.getByText('1 / 2')).not.toBeNull();

    // Cmd+ArrowRight must not navigate
    fireEvent.keyDown(window, { key: 'ArrowRight', metaKey: true });
    expect(useCanvasStore.getState().expandedPreviewId).toBe('prev-1');

    // Plain ArrowRight advances to prev-2
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(useCanvasStore.getState().expandedPreviewId).toBe('prev-2');

    // Plain ArrowLeft steps back to prev-1
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(useCanvasStore.getState().expandedPreviewId).toBe('prev-1');
  });

  it('navigates versions and toggles side-by-side compare mode', () => {
    const r1 = makeResult('res-1', 'strat-1', 1, 'run-1');
    const r2 = makeResult('res-2', 'strat-1', 2, 'run-2');
    mocks.filesById.set('res-1', { 'index.html': '<h1>v1</h1>' });
    mocks.filesById.set('res-2', { 'index.html': '<h1>v2</h1>' });

    useCanvasStore.setState({
      nodes: [makePreviewNode('prev-1', 'strat-1', 0)],
      expandedPreviewId: 'prev-1',
    });
    useGenerationStore.setState({ results: [r1, r2] });

    render(<VariantPreviewOverlay />);
    expect(screen.getByText('v1/2')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Compare/i }));
    expect(screen.getByRole('button', { name: /Exit Compare/i })).not.toBeNull();
    expect(screen.getAllByTestId('artifact-preview-frame')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /Exit Compare/i }));
    expect(screen.getAllByTestId('artifact-preview-frame')).toHaveLength(1);
  });

  it('exposes Mark as best / Clear best pick only when autoImprove is enabled', () => {
    mocks.appConfig = { autoImprove: true };
    const r1 = makeResult('res-1', 'strat-1', 1, 'run-1');
    const r2 = makeResult('res-2', 'strat-1', 2, 'run-2');
    mocks.filesById.set('res-1', { 'index.html': '<h1>v1</h1>' });
    mocks.filesById.set('res-2', { 'index.html': '<h1>v2</h1>' });

    useCanvasStore.setState({
      nodes: [makePreviewNode('prev-1', 'strat-1', 0)],
      expandedPreviewId: 'prev-1',
    });
    useGenerationStore.setState({
      results: [r1, r2],
      selectedVersions: { 'strat-1': 'res-1' },
    });

    render(<VariantPreviewOverlay />);

    // res-2 is newest (default best), viewing res-1 exposes Mark as best
    fireEvent.click(screen.getByRole('button', { name: /Mark as best/i }));
    expect(useGenerationStore.getState().userBestOverrides['strat-1']).toBe('res-1');

    fireEvent.click(screen.getByRole('button', { name: /Clear best pick/i }));
    expect(useGenerationStore.getState().userBestOverrides['strat-1']).toBeUndefined();
  });
});
