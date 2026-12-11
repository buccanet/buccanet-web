import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** The quiet zone around the code, in modules, that scanners need. */
const MARGIN = 4;

interface QrMatrix {
  /** The width of the code with its quiet zone, in modules. */
  span: number;
  /** One square per dark module, as an SVG path. */
  path: string;
}

/**
 * Encodes text as a QR code in this page: nothing leaves the browser. Level L keeps a long link at the fewest modules,
 * which a phone camera reads best from a screen.
 */
const qrMatrix = (value: string): QrMatrix => {
  const code = qrcode(0, 'L');
  code.addData(value, 'Byte');
  code.make();
  const count = code.getModuleCount();
  const squares: string[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (code.isDark(row, col)) {
        squares.push(`M${col + MARGIN} ${row + MARGIN}h1v1h-1z`);
      }
    }
  }
  return { span: count + 2 * MARGIN, path: squares.join('') };
};

interface QrCodeProps {
  value: string;
  /** What the code holds, for screen readers. */
  label: string;
}

/** A QR code drawn as SVG at the width of its container, dark modules on a light ground so phone cameras read it. */
export const QrCode = ({ value, label }: QrCodeProps) => {
  const { span, path } = useMemo(() => qrMatrix(value), [value]);
  return (
    <svg
      role="img" aria-label={label} viewBox={`0 0 ${span} ${span}`} shapeRendering="crispEdges"
      className="aspect-square w-full max-w-80 rounded-control"
    >
      <rect width={span} height={span} fill="var(--qr-light)" />
      <path d={path} fill="var(--qr-dark)" />
    </svg>
  );
};
