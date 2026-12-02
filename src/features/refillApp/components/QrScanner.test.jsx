import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QrScanner from './QrScanner';

const jsQR = vi.fn();
vi.mock('jsqr', () => ({ default: (...args) => jsQR(...args) }));

const setMedia = (value) =>
  Object.defineProperty(navigator, 'mediaDevices', { value, configurable: true });

beforeEach(() => {
  jsQR.mockReset();
});
afterEach(() => {
  setMedia(undefined);
  vi.restoreAllMocks();
});

describe('QrScanner', () => {
  it('says so and offers typing when the device has no camera API', async () => {
    setMedia(undefined);
    render(<QrScanner onScan={() => {}} onClose={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/No usable camera/);
  });

  it('explains a refused camera permission', async () => {
    setMedia({
      getUserMedia: vi
        .fn()
        .mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' })),
    });
    render(<QrScanner onScan={() => {}} onClose={() => {}} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Camera access was refused/);
  });

  it('closes on request', async () => {
    setMedia(undefined);
    const onClose = vi.fn();
    render(<QrScanner onScan={() => {}} onClose={onClose} />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Close the camera' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('reads a code once even when the camera sees it many times, and releases the camera on close', async () => {
    const stop = vi.fn();
    setMedia({ getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }) });
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue();
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', {
      get: () => 320,
      configurable: true,
    });
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', {
      get: () => 240,
      configurable: true,
    });
    Object.defineProperty(HTMLVideoElement.prototype, 'readyState', {
      get: () => 4,
      configurable: true,
    });
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      drawImage: vi.fn(),
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    }));
    jsQR.mockReturnValue({ data: 'HEDIX:U:ABCDEFGHJKLM' });

    const onScan = vi.fn();
    const { unmount } = render(<QrScanner onScan={onScan} onClose={() => {}} />);
    await waitFor(() => expect(onScan).toHaveBeenCalledWith('HEDIX:U:ABCDEFGHJKLM'), {
      timeout: 3000,
    });
    await new Promise((r) => setTimeout(r, 400));
    expect(onScan).toHaveBeenCalledTimes(1);
    unmount();
    expect(stop).toHaveBeenCalled();
  });
});
