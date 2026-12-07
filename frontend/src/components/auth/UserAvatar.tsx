import { useEffect, useState } from 'react';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { AuthUser } from '@/types/auth';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  user: AuthUser | null;
  /** Width and height in pixels. */
  size?: number;
  className?: string;
}

/**
 * The user's picture: their uploaded avatar, else their Google photo, else the
 * default avatar. Also falls back to the default if the picture fails to load.
 */
export const UserAvatar = ({ user, size = 32, className }: UserAvatarProps) => {
  const [failed, setFailed] = useState(false);
  const url = user?.avatarUrl ?? null;

  // A new picture deserves a new chance to load.
  useEffect(() => setFailed(false), [url]);

  return (
    <img
      src={url && !failed ? url : defaultAvatar}
      alt=""
      width={size}
      height={size}
      // Google photo hosts can refuse requests that carry a referrer.
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={cn('shrink-0 rounded-full object-cover', className)}
    />
  );
};