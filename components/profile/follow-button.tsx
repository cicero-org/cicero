'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { Button } from '@/components/ui/button';
import { follow, unfollow } from '@/app/(main)/actions/followActions';
import { loginHref } from '@/lib/auth-redirect';
import { cn } from '@/lib/utils';

export function FollowButton({
  followeeId,
  initialIsFollowing,
  signedIn = true,
  returnTo,
  className,
}: {
  followeeId: string;
  initialIsFollowing: boolean;
  signedIn?: boolean;
  /** Path to return to after sign-in (e.g. `/users/jane`). */
  returnTo?: string;
  className?: string;
}) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Button asChild size="lg" className={cn('w-full md:w-auto', className)}>
        <Link href={loginHref(returnTo) as Route}>Follow</Link>
      </Button>
    );
  }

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
