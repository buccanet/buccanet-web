import { Avatar } from '@/components/ui/Avatar';
import type { DeviceKind } from '@/sdk/types';
import { usePhotoUrl } from '@/sdk/useBuccanet';

interface PhotoAvatarProps {
  name: string;
  kind: DeviceKind;
  /** The photo id of the member, contact or device. */
  photo?: string | null;
  size?: number;
}

/** The avatar of a member, a contact or a device: its photo once loaded, its initials before or without one. */
export const PhotoAvatar = ({ photo, ...props }: PhotoAvatarProps) => <Avatar {...props} src={usePhotoUrl(photo)} />;
