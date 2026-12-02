import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useStaffAction } from './useStaffAction';

describe('useStaffAction', () => {
  it('returns the data of a successful action and clears any earlier outcome', async () => {
    const { result } = renderHook(() => useStaffAction());
    let out;
    await act(async () => {
      out = await result.current.run(async () => ({ data: { id: 'x' } }));
    });
    expect(out).toEqual({ id: 'x' });
    expect(result.current.outcome).toBeNull();
  });

  it('turns an error into an outcome and returns false', async () => {
    const { result } = renderHook(() => useStaffAction());
    let out;
    await act(async () => {
      out = await result.current.run(async () => ({
        error: {
          status: 409,
          data: { error: { message: 'm', details: { reason: 'SLOT_WRONG' } } },
        },
      }));
    });
    expect(out).toBe(false);
    expect(result.current.outcome).toEqual({ kind: 'refused', reason: 'SLOT_WRONG', message: 'm' });
  });

  it('ignores a second tap while an action is running', async () => {
    const { result } = renderHook(() => useStaffAction());
    let release;
    const slow = vi.fn(() => new Promise((r) => (release = r)));
    const second = vi.fn(async () => ({ data: {} }));
    let first;
    await act(async () => {
      first = result.current.run(slow);
    });
    let secondResult;
    await act(async () => {
      secondResult = await result.current.run(second);
    });
    expect(secondResult).toBe(false);
    expect(second).not.toHaveBeenCalled();
    await act(async () => {
      release({ data: {} });
      await first;
    });
    expect(slow).toHaveBeenCalledTimes(1);
  });

  it('retry sends exactly the same request again after a lost connection', async () => {
    const { result } = renderHook(() => useStaffAction());
    const request = vi
      .fn()
      .mockResolvedValueOnce({ error: { status: 'FETCH_ERROR' } })
      .mockResolvedValueOnce({ data: { item: 1 } });
    await act(async () => {
      await result.current.run(request);
    });
    expect(result.current.outcome).toEqual({ kind: 'network' });
    let out;
    await act(async () => {
      out = await result.current.retry();
    });
    expect(request).toHaveBeenCalledTimes(2);
    expect(out).toEqual({ item: 1 });
    expect(result.current.outcome).toBeNull();
    await act(async () => {
      await result.current.retry();
    });
    expect(request).toHaveBeenCalledTimes(2);
  });
});
