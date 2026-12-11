/** Opens the browser's file chooser from the app's own buttons; the input it uses is never shown. */

interface PickOptions {
  accept: string;
  multiple: boolean;
  /** Asks a phone for its camera in place of its files. */
  capture?: 'environment' | 'user';
}

export const pickFiles = ({ accept, multiple, capture }: PickOptions): Promise<File[]> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    if (capture) {
      input.setAttribute('capture', capture);
    }
    input.addEventListener('change', () => resolve([...(input.files ?? [])]), { once: true });
    input.addEventListener('cancel', () => resolve([]), { once: true });
    input.click();
  });
