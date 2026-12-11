import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';

import type { CropBox, Stroke } from '../utils/imageJob';
import type { ImageEdits } from '../utils/prepare';

export type EditTool = 'crop' | 'draw' | null;

interface ImageStageProps {
  url: string;
  edits: ImageEdits;
  tool: EditTool;
  color: string;
  onEdits: (edits: ImageEdits) => void;
}

/** A pen's width, as a share of the picture's width. */
const PEN = 0.012;
const FULL: CropBox = { x: 0, y: 0, width: 1, height: 1 };
/** The smallest crop, as a share of each side. */
const MIN_CROP = 0.1;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** The picture's natural size, once it loaded. */
const useNaturalSize = (url: string) => {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = url;
  }, [url]);
  return size;
};

/** Where a pointer stands over the stage, in shares of its width and height. */
const shareAt = (event: PointerEvent, element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  const x = clamp((event.clientX - box.left) / box.width, 0, 1);
  return { x, y: clamp((event.clientY - box.top) / box.height, 0, 1) };
};

/** Drawing: each press starts a stroke in the chosen colour that follows the pointer. */
const useDrawing = (edits: ImageEdits, color: string, onEdits: (edits: ImageEdits) => void) => {
  const current = useRef<Stroke | null>(null);
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      current.current = { color, width: PEN, points: [shareAt(event, event.currentTarget)] };
      onEdits({ ...edits, strokes: [...edits.strokes, current.current] });
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const stroke = current.current;
      if (stroke && event.buttons > 0) {
        stroke.points = [...stroke.points, shareAt(event, event.currentTarget)];
        onEdits({ ...edits, strokes: [...edits.strokes.slice(0, -1), { ...stroke }] });
      }
    },
    onPointerUp: () => {
      current.current = null;
    },
  };
};

const resized = (crop: CropBox, dx: number, dy: number): CropBox => ({
  ...crop,
  width: clamp(crop.width + dx, MIN_CROP, 1 - crop.x),
  height: clamp(crop.height + dy, MIN_CROP, 1 - crop.y),
});

const moved = (crop: CropBox, dx: number, dy: number): CropBox => ({
  ...crop, x: clamp(crop.x + dx, 0, 1 - crop.width), y: clamp(crop.y + dy, 0, 1 - crop.height),
});

/** Cropping: a drag inside the frame moves it, a drag from its corner resizes it. */
const useCropping = (edits: ImageEdits, onEdits: (edits: ImageEdits) => void) => {
  const start = useRef<{ x: number; y: number; crop: CropBox; corner: boolean } | null>(null);
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>, corner: boolean, stage: HTMLElement) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { ...shareAt(event, stage), crop: edits.crop ?? FULL, corner };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>, stage: HTMLElement) => {
      const from = start.current;
      if (!from || event.buttons === 0) {
        return;
      }
      const at = shareAt(event, stage);
      const [dx, dy] = [at.x - from.x, at.y - from.y];
      const { crop } = from;
      onEdits({ ...edits, crop: from.corner ? resized(crop, dx, dy) : moved(crop, dx, dy) });
    },
  };
};

const path = (stroke: Stroke): string =>
  stroke.points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x * 1000} ${point.y * 1000}`).join(' ');

/** The strokes over the stage, each as wide, in shares of the picture's width, as it will be sent. */
const Strokes = ({ strokes, stageWidth }: { strokes: Stroke[]; stageWidth: number }) => (
  <svg
    viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden
    className="pointer-events-none absolute inset-0 size-full"
  >
    {strokes.map((stroke, index) => (
      <path
        // A stroke keeps its place in the drawing.
        key={index} d={path(stroke)} fill="none" stroke={stroke.color} strokeLinecap="round" strokeLinejoin="round"
        strokeWidth={stroke.width * stageWidth} vectorEffect="non-scaling-stroke"
      />
    ))}
  </svg>
);

const FRAME = 'absolute border-2 border-media-fg shadow-[0_0_0_100vmax_var(--media-scrim)]';
const HANDLE = 'absolute -end-3 -bottom-3 size-6 cursor-nwse-resize rounded-full border-2 border-media-fg bg-accent';

interface CropFrameProps {
  crop: CropBox;
  active: boolean;
  stage: RefObject<HTMLDivElement | null>;
  cropping: ReturnType<typeof useCropping>;
}

/** The crop's frame, the rest dimmed; while cropping, a drag moves it and its corner resizes it. */
const CropFrame = ({ crop, active, stage, cropping }: CropFrameProps) => {
  const handlers = (corner: boolean) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) =>
      stage.current && cropping.onPointerDown(event, corner, stage.current),
    onPointerMove: (event: PointerEvent<HTMLElement>) => stage.current && cropping.onPointerMove(event, stage.current),
  });
  const box = {
    left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%`,
  };
  return (
    <div className={`${FRAME} ${active ? 'cursor-move' : 'pointer-events-none'}`} style={box} {...handlers(false)}>
      {active ? <span className={HANDLE} {...handlers(true)} /> : null}
    </div>
  );
};

/**
 * A photo as it will be sent: turned, with the person's drawing over it and the crop frame while cropping. The stage
 * keeps the turned picture's shape, so strokes and the crop are kept as shares of it.
 */
export const ImageStage = ({ url, edits, tool, color, onEdits }: ImageStageProps) => {
  const size = useNaturalSize(url);
  const stage = useRef<HTMLDivElement>(null);
  const drawing = useDrawing(edits, color, onEdits);
  const cropping = useCropping(edits, onEdits);
  if (!size) {
    return null;
  }
  const turned = edits.rotation % 180 !== 0;
  const ratio = turned ? size.height / size.width : size.width / size.height;
  const imageStyle = {
    width: turned ? `${(size.width / size.height) * 100}%` : '100%',
    height: turned ? `${(size.height / size.width) * 100}%` : '100%',
    transform: `translate(-50%, -50%) rotate(${edits.rotation}deg)`,
  };
  return (
    <div
      ref={stage} className="relative max-h-full max-w-full touch-none select-none"
      style={{ aspectRatio: ratio, height: '100%' }} {...(tool === 'draw' ? drawing : {})}
    >
      <img src={url} alt="" draggable={false} style={imageStyle} className="absolute start-1/2 top-1/2 max-w-none" />
      <Strokes strokes={edits.strokes} stageWidth={stage.current?.offsetWidth ?? 0} />
      {tool === 'crop' || edits.crop ? (
        <CropFrame crop={edits.crop ?? FULL} active={tool === 'crop'} stage={stage} cropping={cropping} />
      ) : null}
    </div>
  );
};
