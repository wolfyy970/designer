/**
 * Unified prompt body resolution — every prompt body lives in either
 * `@auto-designer/pi`'s bundled prompts or a host-side glue template.
 */
import { loadDesignerSystemPrompt, loadPackagePromptBody } from '@auto-designer/pi';
import type { PromptKey } from '../../src/lib/prompts/defaults.ts';
import {
  INCUBATOR_USER_INPUTS_TEMPLATE,
  DESIGNER_HYPOTHESIS_INPUTS_TEMPLATE,
} from './prompt-templates.ts';

export type PromptSource =
  | { kind: 'system' }
  | { kind: 'glue'; body: string }
  | { kind: 'package'; file: string };

/**
 * Compile-time exhaustive routing table for every `PromptKey`.
 * Adding a key to `PromptKey` without mapping it here fails type-checking.
 */
export const PROMPT_SOURCES: Readonly<Record<PromptKey, PromptSource>> = {
  'designer-agentic-system': { kind: 'system' },
  'incubator-user-inputs': { kind: 'glue', body: INCUBATOR_USER_INPUTS_TEMPLATE },
  'designer-hypothesis-inputs': { kind: 'glue', body: DESIGNER_HYPOTHESIS_INPUTS_TEMPLATE },
  'hypotheses-generator-system': { kind: 'package', file: 'gen-hypotheses.md' },
  'evaluator-design-quality': { kind: 'package', file: 'eval-design-quality.md' },
  'evaluator-strategy-fidelity': { kind: 'package', file: 'eval-strategy-fidelity.md' },
  'evaluator-implementation': { kind: 'package', file: 'eval-implementation.md' },
  'inputs-gen-research-context': { kind: 'package', file: 'gen-research.md' },
  'inputs-gen-objectives-metrics': { kind: 'package', file: 'gen-objectives.md' },
  'inputs-gen-design-constraints': { kind: 'package', file: 'gen-constraints.md' },
  'incubator-brainstorm-system': { kind: 'package', file: 'gen-brainstorm.md' },
  'incubator-curation-system': { kind: 'package', file: 'gen-curation.md' },
  'design-system-extract-system': { kind: 'package', file: 'ds-extract.md' },
  'design-system-extract-user-input': { kind: 'package', file: 'ds-extract-input.md' },
  'designer-agentic-revision-user': { kind: 'package', file: 'revise.md' },
  'designer-agent-instructions': { kind: 'package', file: 'design-agent-instructions.md' },
};

/**
 * Resolve prompt body by key. Routes to the appropriate source:
 * - `designer-agentic-system` → package's `_designer-system.md`
 * - `incubator-user-inputs` / `designer-hypothesis-inputs` → glue templates
 * - everything else → bundled package prompt template
 */
export async function getPromptBody(key: PromptKey): Promise<string> {
  if (!Object.hasOwn(PROMPT_SOURCES, key)) {
    throw new Error(`getPromptBody: unhandled PromptKey "${key}"`);
  }
  const source = PROMPT_SOURCES[key];
  switch (source.kind) {
    case 'system':
      return loadDesignerSystemPrompt();
    case 'glue':
      return source.body;
    case 'package':
      return loadPackagePromptBody(source.file);
  }
}
