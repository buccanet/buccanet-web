/**
 * The bytes of attachments, kept in an IndexedDB database of their own, one per device of this browser. The SDK
 * reaches it through `put`, `get` and `delete`, which each return a promise; a device that is deleted takes its
 * database with it.
 */

const STORE = 'media';

const databaseName = (storageKey: string): string => `buccanet-media-${storageKey}`;

const request = <T>(started: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    started.onsuccess = () => resolve(started.result);
    started.onerror = () => reject(started.error);
  });

const open = (name: string): Promise<IDBDatabase> => {
  const opening = indexedDB.open(name, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  return request(opening);
};

/** The store the SDK writes attachments, their parts and their thumbnails into. */
export interface MediaStore {
  put: (key: string, bytes: Uint8Array) => Promise<void>;
  get: (key: string) => Promise<Uint8Array | undefined>;
  delete: (key: string) => Promise<void>;
}

/** A store over one device's database, opened on first use and opened again after the browser closed it. */
export const openMediaStore = (storageKey: string): MediaStore => {
  let connection: Promise<IDBDatabase> | null = null;
  const database = (): Promise<IDBDatabase> => {
    connection ??= open(databaseName(storageKey)).then((db) => {
      db.onclose = () => {
        connection = null;
      };
      return db;
    }, (error: unknown) => {
      connection = null;
      throw error;
    });
    return connection;
  };
  const store = async (mode: IDBTransactionMode): Promise<IDBObjectStore> =>
    (await database()).transaction(STORE, mode).objectStore(STORE);
  return {
    put: async (key, bytes) => {
      await request((await store('readwrite')).put(bytes, key));
    },
    get: async (key) => (await request((await store('readonly')).get(key))) as Uint8Array | undefined,
    delete: async (key) => {
      await request((await store('readwrite')).delete(key));
    },
  };
};

/** Deletes every attachment a deleted device kept. */
export const deleteMediaStore = (storageKey: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const deleting = indexedDB.deleteDatabase(databaseName(storageKey));
    deleting.onsuccess = () => resolve();
    deleting.onerror = () => reject(deleting.error);
  });
