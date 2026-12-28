import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ScanLine } from 'lucide-react';
import { Button, Notice } from './ui';
import { Modal } from './Modal';
import { DialogBody } from './ui/dialog';

export function QRScanner({ label, onCode }: { label: string; onCode: (v: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)} aria-label={`Scan ${label}`}>
        <ScanLine size={17} /> Scan
      </Button>
      {open && (
        <Scanner
          label={label}
          close={() => setOpen(false)}
          onCode={(v) => {
            onCode(v);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function Scanner({
  label,
  close,
  onCode,
}: {
  label: string;
  close: () => void;
  onCode: (v: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number>(0);
  const done = useRef(false);
  const alive = useRef(true);

  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      done.current = true;
      window.clearTimeout(timer.current);
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function start() {
    setError('');
    done.current = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera permission requires HTTPS or localhost. Enter the printed token instead.');
      }
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      if (!alive.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      setRunning(true);

      // Throttle jsQR decoding to ~7 fps to avoid saturating mobile CPU/main thread.
      const scan = () => {
        if (done.current || !alive.current) return;
        const vEl = video.current;
        const cEl = canvas.current;
        if (vEl && cEl && vEl.videoWidth) {
          const scale = Math.min(1, 800 / vEl.videoWidth);
          cEl.width = Math.round(vEl.videoWidth * scale);
          cEl.height = Math.round(vEl.videoHeight * scale);
          const ctx = cEl.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vEl, 0, 0, cEl.width, cEl.height);
            const image = ctx.getImageData(0, 0, cEl.width, cEl.height);
            const result = jsQR(image.data, image.width, image.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (result?.data) {
              done.current = true;
              onCode(result.data);
              return;
            }
          }
        }
        timer.current = window.setTimeout(scan, 150);
      };
      scan();
    } catch (e) {
      stream.current?.getTracks().forEach((t) => t.stop());
      setRunning(false);
      setError(e instanceof Error ? e.message : 'Camera unavailable. Enter the printed token.');
    }
  }

  return (
    <Modal
      title={`Scan ${label}`}
      description="Camera frames are decoded locally in the browser and never uploaded."
      close={close}
    >
      <DialogBody>
        <div className="relative flex min-h-[230px] items-center justify-center overflow-hidden rounded-lg bg-[#18312e] p-4 text-center text-emerald-100">
          <video ref={video} playsInline muted autoPlay className="block max-h-[380px] max-w-full" />
          <canvas ref={canvas} hidden />
          {!running && (
            <div className="absolute flex flex-col items-center gap-2">
              <Camera size={34} className="text-emerald-300" />
              <p className="text-sm font-medium">Camera not started</p>
            </div>
          )}
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
        {!running && (
          <Button variant="primary" onClick={start}>
            Enable camera
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          Point the camera at the QR label. Decoding fills the token field; nothing is committed until
          you resolve and confirm the pair.
        </p>
      </DialogBody>
    </Modal>
  );
}
