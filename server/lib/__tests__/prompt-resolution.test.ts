import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import { stripFrontmatter } from '@auto-designer/pi';
import { getPromptBody, PROMPT_SOURCES } from '../prompt-resolution.ts';
import {
  INCUBATOR_USER_INPUTS_TEMPLATE,
  DESIGNER_HYPOTHESIS_INPUTS_TEMPLATE,
} from '../prompt-templates.ts';
import { PROMPT_KEYS, type PromptKey } from '../../../src/lib/prompts/defaults.ts';

function repoPath(...segments: string[]): string {
  return path.resolve(process.cwd(), ...segments);
}

const PACKAGE_PROMPT_ENTRIES: [PromptKey, string][] = (
  Object.entries(PROMPT_SOURCES) as [PromptKey, (typeof PROMPT_SOURCES)[PromptKey]][]
)
  .filter((entry): entry is [PromptKey, { kind: 'package'; file: string }] => entry[1].kind === 'package')
  .map(([key, src]) => [key, src.file]);

describe('getPromptBody', () => {
  it('maps every canonical PromptKey in PROMPT_KEYS exhaustively', () => {
    expect(Object.keys(PROMPT_SOURCES).sort()).toEqual([...PROMPT_KEYS].sort());
  });

  it('routes incubator-user-inputs to glue template', async () => {
    const body = await getPromptBody('incubator-user-inputs');
    expect(body).toBe(INCUBATOR_USER_INPUTS_TEMPLATE);
  });

  it('routes designer-hypothesis-inputs to glue template', async () => {
    const body = await getPromptBody('designer-hypothesis-inputs');
    expect(body).toBe(DESIGNER_HYPOTHESIS_INPUTS_TEMPLATE);
  });

  it('routes designer-agentic-system to the @auto-designer/pi bundled body', async () => {
    const body = await getPromptBody('designer-agentic-system');
    const promptPath = repoPath('packages', 'auto-designer-pi', 'prompts', '_designer-system.md');
    const raw = await fs.readFile(promptPath, 'utf8');
    expect(body.trim()).toBe(stripFrontmatter(raw).trim());
  });

  it.each(PACKAGE_PROMPT_ENTRIES)(
    'routes %s to existing package prompt %s',
    async (key, filename) => {
      const body = await getPromptBody(key);
      expect(body.trim().length).toBeGreaterThan(0);
      const promptPath = repoPath('packages', 'auto-designer-pi', 'prompts', filename);
      const raw = await fs.readFile(promptPath, 'utf8');
      expect(body.trim()).toBe(stripFrontmatter(raw).trim());
    },
  );

  it('throws when handed a key with no resolver', async () => {
    await expect(getPromptBody('not-a-real-key' as unknown as PromptKey)).rejects.toThrow(
      /unhandled PromptKey/u,
    );
  });

  it('routes the DESIGN.md extraction prompt to the authoritative authoring contract', async () => {
    const body = await getPromptBody('design-system-extract-system');

    expect(body).toContain('Google Labs / Stitch format');
    expect(body).toContain('Write the complete document to `DESIGN.md` in the workspace root.');
    expect(body).toContain('Return only the file content in that file.');
    expect(body).toContain('Do not use non-spec top-level token groups');
  });
});
