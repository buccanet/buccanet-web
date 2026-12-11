import { useRef, useState, type DragEvent } from 'react';

const carriesFiles = (event: DragEvent): boolean => event.dataTransfer.types.includes('Files');

/** Files dragged over a room show where they go, and dropped they go to the preview; null takes no drop. */
export const useFileDrop = (onFiles: ((files: File[]) => void) | null) => {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  if (!onFiles) {
    return { over: false, handlers: {} };
  }
  return {
    over,
    handlers: {
      onDragEnter: (event: DragEvent) => {
        if (carriesFiles(event)) {
          depth.current += 1;
          setOver(true);
        }
      },
      onDragOver: (event: DragEvent) => carriesFiles(event) && event.preventDefault(),
      onDragLeave: () => {
        depth.current = Math.max(0, depth.current - 1);
        setOver(depth.current > 0);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        onFiles([...event.dataTransfer.files]);
      },
    },
  };
};
