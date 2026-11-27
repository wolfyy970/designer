import { describe, expect, it } from 'vitest';
import { LLMResponseSchema } from '../../routes/incubate.ts';

describe('incubate LLM response backward-compatible parsing', () => {
  it('parses responses with "hypotheses" key (new format)', () => {
    const raw = {
      dimensions: [{ name: 'D1', range: 'A-B', isConstant: false }],
      hypotheses: [
        { name: 'H1', hypothesis: 'Bold colors', rationale: 'R1', measurements: 'M1' },
        { name: 'H2', hypothesis: 'Minimal layout', rationale: 'R2', measurements: 'M2' },
      ],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.dimensions).toHaveLength(1);
    expect(result.hypotheses).toHaveLength(2);
    expect(result.hypotheses[0].name).toBe('H1');
    expect(result.hypotheses[0].hypothesis).toBe('Bold colors');
    expect(result.hypotheses[1].name).toBe('H2');
  });

  it('parses responses with "variants" key (legacy format)', () => {
    const raw = {
      dimensions: [],
      variants: [
        { name: 'V1', hypothesis: 'Legacy approach', rationale: 'R', measurements: '' },
      ],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.hypotheses).toHaveLength(1);
    expect(result.hypotheses[0].name).toBe('V1');
    expect(result.hypotheses[0].hypothesis).toBe('Legacy approach');
  });

  it('prefers "hypotheses" over "variants" when both present', () => {
    const raw = {
      dimensions: [],
      hypotheses: [{ name: 'From-hypotheses', hypothesis: 'H' }],
      variants: [{ name: 'From-variants', hypothesis: 'V' }],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.hypotheses).toHaveLength(1);
    expect(result.hypotheses[0].name).toBe('From-hypotheses');
  });

  it('handles responses with neither hypotheses nor variants', () => {
    const raw = { dimensions: [{ name: 'D1', range: 'X-Y' }] };
    const result = LLMResponseSchema.parse(raw);
    expect(result.hypotheses).toEqual([]);
    expect(result.dimensions).toHaveLength(1);
  });

  it('falls back primaryEmphasis to hypothesis field', () => {
    const raw = {
      dimensions: [],
      variants: [{ name: 'Old', primaryEmphasis: 'Emphasis text', rationale: 'R' }],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.hypotheses[0].hypothesis).toBe('Emphasis text');
  });

  it('normalizes array dimension range and array measurements into strings', () => {
    const raw = {
      dimensions: [{ name: 'Density', range: ['Sparse', 'Dense'] }],
      hypotheses: [
        {
          name: 'H1',
          hypothesis: 'Compact workspace',
          measurements: ['Click-test filter bar', 'Verify zero overflow'],
        },
      ],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.dimensions[0].range).toBe('Sparse, Dense');
    expect(result.hypotheses[0].measurements).toBe('Click-test filter bar; Verify zero overflow');
  });

  it('each parsed strategy has a generated id', () => {
    const raw = {
      hypotheses: [{ name: 'H1' }, { name: 'H2' }],
    };

    const result = LLMResponseSchema.parse(raw);
    expect(result.hypotheses[0].id).toBeTruthy();
    expect(result.hypotheses[1].id).toBeTruthy();
    expect(result.hypotheses[0].id).not.toBe(result.hypotheses[1].id);
  });

  it('applies defaults for missing optional fields', () => {
    const raw = { hypotheses: [{}] };
    const result = LLMResponseSchema.parse(raw);

    expect(result.hypotheses[0].name).toBe('Unnamed Hypothesis');
    expect(result.hypotheses[0].hypothesis).toBe('');
    expect(result.hypotheses[0].rationale).toBe('');
    expect(result.hypotheses[0].measurements).toBe('');
    expect(result.hypotheses[0].dimensionValues).toEqual({});
  });
});
