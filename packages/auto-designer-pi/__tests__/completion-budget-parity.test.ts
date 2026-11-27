/**
 * Verifies that `buildModel()` and `maxCompletionBudgetForContextWindow()` honour
 * the host's `config/completion-budget.json` when supplied via `budgetConfig`
 * (which `server/services/pi-agent-runtime.ts` passes into `createSession`), so
 * large-context models are no longer clamped at the 32k standalone fallback.
 */
import { describe, expect, it } from 'vitest';

import hostConfig from '../../../config/completion-budget.json';
import {
  DEFAULT_COMPLETION_BUDGET,
  maxCompletionBudgetForContextWindow,
  type CompletionBudgetConfig,
} from '../src/internal/completion-budget';
import { buildModel } from '../src/model';

const HOST_BUDGET: CompletionBudgetConfig = {
  minCompletion: hostConfig.minCompletion,
  absoluteCeiling: hostConfig.absoluteCeiling,
  margins: {
    incubate: hostConfig.margins.incubate,
    compaction: hostConfig.margins.compaction,
    agent_turn: hostConfig.margins.agentTurn,
    default: hostConfig.margins.default,
  },
};

describe('completion budget: host config wiring', () => {
  it('uses the host config ceiling and margins when budgetConfig is supplied to buildModel', () => {
    for (const cw of [131_072, 1_048_576]) {
      const model = buildModel({
        provider: { id: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'test' },
        modelId: 'deepseek/deepseek-v4.1-flash',
        contextWindow: cw,
        budgetConfig: HOST_BUDGET,
      });
      expect(model.maxTokens).toBe(Math.min(cw - HOST_BUDGET.margins.default, HOST_BUDGET.absoluteCeiling));
      expect(model.maxTokens).toBeGreaterThan(DEFAULT_COMPLETION_BUDGET.absoluteCeiling);
    }
  });

  it('caps at host absoluteCeiling when contextWindow exceeds it', () => {
    const huge = HOST_BUDGET.absoluteCeiling + 500_000;
    expect(maxCompletionBudgetForContextWindow(huge, undefined, HOST_BUDGET)).toBe(
      HOST_BUDGET.absoluteCeiling,
    );
  });

  it('honours maxOutputTokens product cap when supplied alongside host budgetConfig', () => {
    const model = buildModel({
      provider: { id: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'test' },
      modelId: 'deepseek/deepseek-v4.1-flash',
      contextWindow: 1_048_576,
      budgetConfig: HOST_BUDGET,
      maxOutputTokens: 16_384,
    });
    expect(model.maxTokens).toBe(16_384);
  });

  it('falls back to a 4096 floor when the window cannot cover the margin', () => {
    for (const cw of [1, 4096]) {
      expect(maxCompletionBudgetForContextWindow(cw, undefined, HOST_BUDGET)).toBe(4096);
    }
  });
});
