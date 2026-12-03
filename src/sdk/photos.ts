/**
 * Profile photos as the page shows them: each photo id the snapshot names becomes an object URL
 * over the image the wasm client holds. A URL whose id no member, contact or this device names
 * any more is revoked.
 */

import type { Contact, RoomInfo } from './types';

/** The photo ids a snapshot names: this device's, the members' of every room, the contacts'. */
export const photoIdsOf = (own: string | null, rooms: RoomInfo[], contacts: Contact[]): Set<string> => {
  const members = rooms.flatMap((room) => room.members.map((member) => member.photo));
  const ids = [own, ...members, ...contacts.map((contact) => contact.photo)];
  return new Set(ids.filter((id): id is string => Boolean(id)));
};

const startsWith = (bytes: Uint8Array, prefix: number[], offset = 0): boolean =>
  prefix.every((byte, index) => bytes[offset + index] === byte);

/** The image type, read from the first bytes as the core recognises it. */
export const imageTypeOf = (bytes: Uint8Array): string => {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) {
    return 'image/png';
  }
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp';
  }
  return 'image/jpeg';
};

type LoadPhoto = (id: string) => Promise<Uint8Array | undefined>;

export class PhotoUrls {
  private readonly urls = new Map<string, string>();
  private readonly loading = new Set<string>();
  private wanted = new Set<string>();

  constructor(
    private readonly load: LoadPhoto,
    private readonly onChange: (urls: Record<string, string>) => void,
  ) {}

  /** Loads the ids not held yet and revokes the URLs of ids no longer named. */
  follow(ids: Set<string>): void {
    this.wanted = ids;
    const stale = [...this.urls.keys()].filter((id) => !ids.has(id));
    stale.forEach((id) => {
      URL.revokeObjectURL(this.urls.get(id) as string);
      this.urls.delete(id);
    });
    if (stale.length > 0) {
      this.publish();
    }
    ids.forEach((id) => void this.fetch(id).catch((error: unknown) => console.warn('buccanet', error)));
  }

  private async fetch(id: string): Promise<void> {
    if (this.urls.has(id) || this.loading.has(id)) {
      return;
    }
    this.loading.add(id);
    const bytes = await this.load(id).finally(() => this.loading.delete(id));
    if (!bytes || !this.wanted.has(id)) {
      return;
    }
    this.urls.set(id, URL.createObjectURL(new Blob([bytes as BlobPart], { type: imageTypeOf(bytes) })));
    this.publish();
  }

  private publish(): void {
    this.onChange(Object.fromEntries(this.urls));
  }
}
