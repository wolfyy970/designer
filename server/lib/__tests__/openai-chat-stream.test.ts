import { describe, expect, it, vi, afterEach } from 'vitest';
import { OPENROUTER_CREDIT_EXHAUSTED_MESSAGE } from '../../../src/lib/openrouter-budget.ts';
import { streamOpenAICompatibleChat } from '../openai-chat-stream.ts';

function streamResponse(lines: string[]): Response {
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(`${lines.join('\n')}\n`));
        controller.close();
      },
    }),
    { status: 200 },
  );
}

describe('streamOpenAICompatibleChat OpenRouter credit errors', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps pre-stream 402 errors to credit exhaustion copy', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      new Response(
        JSON.stringify({ error: { code: 402, message: 'Your account has insufficient credits.' } }),
        { status: 402 },
      ),
    ));

    await expect(
      streamOpenAICompatibleChat(
        'https://openrouter.ai/api/v1/chat/completions',
        {},
        { errorMap: {}, providerLabel: 'OpenRouter' },
        () => {},
      ),
    ).rejects.toThrow(OPENROUTER_CREDIT_EXHAUSTED_MESSAGE);
  });

  it('maps mid-stream error chunks to credit exhaustion copy', async () => {
    vi.stubGlobal('fetch', vi.fn(async () =>
      streamResponse([
        'data: {"error":{"code":402,"message":"Your account has insufficient credits."},"choices":[{"delta":{"content":""},"finish_reason":"error"}]}',
      ]),
    ));

    await expect(
      streamOpenAICompatibleChat(
        'https://openrouter.ai/api/v1/chat/completions',
        {},
        { errorMap: {}, providerLabel: 'OpenRouter' },
        () => {},
      ),
    ).rejects.toThrow(OPENROUTER_CREDIT_EXHAUSTED_MESSAGE);
  });

  it('flushes a trailing delta and usage chunk when the stream ends without a final newline', async () => {
    const payload = [
      'data: {"choices":[{"delta":{"content":"Hello "}}]}',
      'data: {"choices":[{"delta":{"content":"world"},"finish_reason":"stop"}],"usage":{"prompt_tokens":12,"completion_tokens":4,"total_tokens":16}}',
    ].join('\n');

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            new ReadableStream({
              start(controller) {
                controller.enqueue(new TextEncoder().encode(payload));
                controller.close();
              },
            }),
            { status: 200 },
          ),
      ),
    );

    const deltas: string[] = [];
    const res = await streamOpenAICompatibleChat(
      'https://openrouter.ai/api/v1/chat/completions',
      {},
      { errorMap: {}, providerLabel: 'OpenRouter' },
      (acc) => {
        deltas.push(acc);
      },
    );

    expect(res.raw).toBe('Hello world');
    expect(deltas).toEqual(['Hello ', 'Hello world']);
    expect(res.metadata).toMatchObject({
      promptTokens: 12,
      completionTokens: 4,
      totalTokens: 16,
    });
  });
});
