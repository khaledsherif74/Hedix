import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isRepeatRead } from '../staffRules';

const READ_EVERY_MS = 120;
const MAX_WIDTH = 640;

export default function QrScanner({ onScan, onClose }) {
  const { t } = useTranslation();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [state, setState] = useState('starting');

  useEffect(() => {
    let stream = null;
    let raf = 0;
    let stopped = false;
    let last = null;
    let lastTick = 0;

    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setState('unsupported');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch (err) {
        const name = err && err.name;
        if (name === 'NotAllowedError' || name === 'SecurityError') setState('denied');
        else if (name === 'NotFoundError' || name === 'OverconstrainedError')
          setState('unsupported');
        else setState('error');
        return;
      }
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const video = videoRef.current;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        /* autoplay refused: the frame loop below still waits for real video data */
      }
      let jsQR;
      try {
        ({ default: jsQR } = await import('jsqr'));
      } catch {
        setState('error');
        return;
      }
      if (stopped) return;
      setState('scanning');
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const tick = (time) => {
        if (stopped) return;
        raf = requestAnimationFrame(tick);
        if (time - lastTick < READ_EVERY_MS) return;
        lastTick = time;
        if (video.readyState < 2 || !video.videoWidth) return;
        const width = Math.min(video.videoWidth, MAX_WIDTH);
        const height = Math.round((width * video.videoHeight) / video.videoWidth);
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(video, 0, 0, width, height);
        const image = ctx.getImageData(0, 0, width, height);
        const found = jsQR(image.data, width, height, { inversionAttempts: 'dontInvert' });
        if (!found || !found.data) return;
        const now = Date.now();
        if (isRepeatRead(last, found.data, now)) return;
        last = { text: found.data, at: now };
        if (navigator.vibrate) navigator.vibrate(60);
        onScanRef.current(found.data);
      };
      raf = requestAnimationFrame(tick);
    }

    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const failed = state === 'denied' || state === 'unsupported' || state === 'error';

  return (
    <div className="space-y-3">
      {failed ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/5 px-3 py-3 text-sm text-danger"
        >
          {t(`refillApp.scan.${state}`)}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-lg bg-[#0b0d10]">
          <video
            ref={videoRef}
            muted
            playsInline
            aria-label={t('refillApp.scan.aim')}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <span className="absolute left-4 top-4 h-7 w-7 rounded-tl-lg border-l-[3px] border-t-[3px] border-white" />
            <span className="absolute right-4 top-4 h-7 w-7 rounded-tr-lg border-r-[3px] border-t-[3px] border-white" />
            <span className="absolute bottom-4 left-4 h-7 w-7 rounded-bl-lg border-l-[3px] border-b-[3px] border-white" />
            <span className="absolute bottom-4 right-4 h-7 w-7 rounded-br-lg border-r-[3px] border-b-[3px] border-white" />
            <span className="absolute inset-x-8 top-1/2 h-0.5 bg-brand shadow-[0_0_12px_rgb(var(--c-brand))]" />
          </div>
          <p
            className="absolute inset-x-0 bottom-3 text-center text-sm text-white"
            aria-live="polite"
          >
            {state === 'starting' ? t('refillApp.scan.starting') : t('refillApp.scan.aim')}
          </p>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <button
        type="button"
        onClick={onClose}
        className="min-h-12 w-full rounded-full border border-line bg-surface px-4 text-base font-semibold text-ink"
      >
        {t('refillApp.scan.closeCamera')}
      </button>
    </div>
  );
}
