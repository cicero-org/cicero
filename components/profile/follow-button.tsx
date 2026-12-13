'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { follow, unfollow } from '@/app/(main)/actions/followActions';
import { cn } from '@/lib/utils';

export function FollowButton({
  followeeId,
  initialIsFollowing,
  className,
}: {
  followeeId: string;
  initialIsFollowing: boolean;
  className?: string;
}) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    const prev = isFollowing;
    setIsFollowing(!prev);
    startTransition(async () => {
      try {
        if (prev) {
          await unfollow(followeeId);
        } else {
          await follow(followeeId);
        }
      } catch {
        setIsFollowing(prev);
      }
    });
  }

  return (
    <Button
      size="lg"
      className={cn('w-full md:w-auto', className)}
      onClick={handleClick}
      disabled={isPending}
    >
      {isFollowing ? 'Unfollow' : 'Follow'}
    </Button>
  );
}
