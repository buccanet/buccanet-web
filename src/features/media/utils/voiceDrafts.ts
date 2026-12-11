/** Voice messages recorded and not sent, one per room, kept in this browser's IndexedDB until sent or discarded. */

const DATABASE = 'buccanet-voice-drafts';
const STORE = 'drafts';

export interface VoiceDraft {
  blob: Blob;
  /** The loudness sampled while recording, from 0 to 1. */
  levels: number[];
}

const request = <T>(started: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    started.onsuccess = () => resolve(started.result);
    started.onerror = () => reject(started.error);
  });

let opening: Promise<IDBDatabase> | null = null;
const database = (): Promise<IDBDatabase> => {
  if (!opening) {
    const opened = indexedDB.open(DATABASE, 1);
    opened.onupgradeneeded = () => opened.result.createObjectStore(STORE);
    opening = request(opened);
  }
  return opening;
};

const store = async (mode: IDBTransactionMode): Promise<IDBObjectStore> =>
  (await database()).transaction(STORE, mode).objectStore(STORE);

export const readVoiceDraft = async (roomId: string): Promise<VoiceDraft | null> =>
  ((await request((await store('readonly')).get(roomId))) as VoiceDraft | undefined) ?? null;

export const keepVoiceDraft = async (roomId: string, draft: VoiceDraft): Promise<void> => {
  await request((await store('readwrite')).put(draft, roomId));
};

export const dropVoiceDraft = async (roomId: string): Promise<void> => {
  await request((await store('readwrite')).delete(roomId));
};
