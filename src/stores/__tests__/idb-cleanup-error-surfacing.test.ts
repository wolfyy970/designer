/**
 * Locks in the contract of `idbCleanup` from `generation-store.ts`:
 *   1. Never rethrows (so awaited callers don't explode on quota / IDB faults).
 *   2. Logs rejections via `console.error` with the `[idb]` prefix — visible
 *      in production consoles. Mirrors the `[write-gate]`, `[bridge]`,
 *      `[pi-emit]` convention so grep across server + client catches failures.
 */
import { describe, it, expect, vi } from 'vitest';
import { idbCleanup } from '../generation-store';

describe('idbCleanup', () => {
  it('swallows rejections (never rethrows)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(idbCleanup(Promise.reject(new Error('quota')))).resolves.toBeUndefined();
    } finally {
      errSpy.mockRestore();
    }
  });

  it('logs with `[idb]` prefix for grep/observability (production-visible)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const err = new Error('write failed');
      await idbCleanup(Promise.reject(err));
      expect(errSpy).toHaveBeenCalledTimes(1);
      expect(errSpy.mock.calls[0][0]).toBe('[idb] cleanup failed:');
      expect(errSpy.mock.calls[0][1]).toBe(err);
    } finally {
      errSpy.mockRestore();
    }
  });

  it('does not log on resolved promises', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await idbCleanup(Promise.resolve());
      expect(errSpy).not.toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
    }
  });
});
