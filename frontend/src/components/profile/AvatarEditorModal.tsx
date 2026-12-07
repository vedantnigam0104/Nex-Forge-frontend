import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/** Size of the saved avatar in pixels (it is shown much smaller almost everywhere). */
const SIZE = 256;
/** The picture is shrunk to this on its shortest side so dragging stays smooth. */
const WORKING_MIN_SIDE = SIZE * 3;
const MAX_ZOOM = 3;
const KEY_STEP = 8;

interface AvatarEditorModalProps {
  /** The picked image. The dialog is open while this is set. */
  file: File | null;
  saving: boolean;
  onCancel: () => void;
  /** Receives a 256x256 JPEG as a data URL. */
  onSave: (dataUrl: string) => void;
}

const loadWorkingCanvas = (file: File): Promise<HTMLCanvasElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);

      const shortest = Math.min(img.naturalWidth, img.naturalHeight);
      if (!shortest) {
        reject(new Error('That image has no size.'));
        return;
      }

      const ratio = Math.min(1, WORKING_MIN_SIDE / shortest);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image editing is not supported in this browser.'));
        return;
      }

      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be read as an image.'));
    };

    img.src = url;
  });

export const AvatarEditorModal = ({ file, saving, onCancel, onSave }: AvatarEditorModalProps) => {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  // Load the picked file.
  useEffect(() => {
    // When the dialog closes, keep the last picture on screen during the exit animation.
    if (!file) return;

    setSource(null);
    setLoadError(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });

    let cancelled = false;
    loadWorkingCanvas(file)
      .then((canvas) => {
        if (!cancelled) setSource(canvas);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not open that image.');
      });

    return () => {
      cancelled = true;
    };
  }, [file]);

  /** Keeps the picture covering the whole circle: no empty edges. */
  const limitOffset = useCallback(
    (x: number, y: number, z: number) => {
      if (!source) return { x: 0, y: 0 };
      const scale = (SIZE / Math.min(source.width, source.height)) * z;
      const maxX = Math.max(0, (source.width * scale - SIZE) / 2);
      const maxY = Math.max(0, (source.height * scale - SIZE) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [source]
  );

  // Draw the preview (this same canvas is what gets saved).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = (SIZE / Math.min(source.width, source.height)) * zoom;
    const w = source.width * scale;
    const h = source.height * scale;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, SIZE / 2 + offset.x - w / 2, SIZE / 2 + offset.y - h / 2, w, h);
  }, [source, zoom, offset]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!source || saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startY: e.clientY, originX: offset.x, originY: offset.y };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // Pointer distance is in screen pixels, the canvas works in SIZE units.
    const k = SIZE / e.currentTarget.getBoundingClientRect().width;
    setOffset(
      limitOffset(d.originX + (e.clientX - d.startX) * k, d.originY + (e.clientY - d.startY) * k, zoom)
    );
  };

  const endDrag = () => {
    drag.current = null;
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [KEY_STEP, 0],
      ArrowRight: [-KEY_STEP, 0],
      ArrowUp: [0, KEY_STEP],
      ArrowDown: [0, -KEY_STEP],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    setOffset((o) => limitOffset(o.x + move[0], o.y + move[1], zoom));
  };

  const handleZoom = (value: number) => {
    setZoom(value);
    setOffset((o) => limitOffset(o.x, o.y, value));
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !source) return;
    onSave(canvas.toDataURL('image/jpeg', 0.9));
  };

  return (
    <Modal open={file !== null} onClose={saving ? () => undefined : onCancel} labelledBy="avatar-editor-title">
      <div className="p-6">
        <h3 id="avatar-editor-title" className="pr-8 text-base font-semibold text-text-primary">
          Adjust your photo
        </h3>
        <p className="mt-1 text-sm text-text-secondary">Drag to reposition and use the slider to zoom.</p>

        <div className="mt-6 flex justify-center">
          <div
            role="group"
            tabIndex={0}
            aria-label="Photo position. Use the arrow keys to move the picture."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={handleKeyDown}
            className={`relative h-60 w-60 touch-none select-none overflow-hidden rounded-full bg-surface-3 ring-2 ring-accent-500/60 ring-offset-4 ring-offset-surface-2 focus-visible:outline-none focus-visible:ring-accent-400 ${
              source ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            <canvas ref={canvasRef} width={SIZE} height={SIZE} className="h-full w-full" />

            {!source && (
              <div className="absolute inset-0 flex items-center justify-center bg-surface-3 px-6 text-center text-xs text-text-muted">
                {loadError ?? <Loader2 size={20} className="animate-spin" />}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <ZoomOut size={16} className="shrink-0 text-text-muted" />
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            disabled={!source || saving}
            onChange={(e) => handleZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-3 accent-[var(--accent-500)] disabled:cursor-not-allowed disabled:opacity-50"
          />
          <ZoomIn size={16} className="shrink-0 text-text-muted" />
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!source || saving}>
            {saving && <Loader2 size={14} className="animate-spin" />}
            Save photo
          </Button>
        </div>
      </div>
    </Modal>
  );
};