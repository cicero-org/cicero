import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Home, Search, Bell } from 'lucide-react';
import React, { Suspense } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { getCiceroUser } from '@/lib/data/users';
import Image from 'next/image';
import MobileNav from './mobile-nav'; // Import the new mobile nav
import { cn } from '@/lib/utils';

// Statically rendered part of the navigation
function StaticNavLinks() {
  // ... (this component remains the same)
  return (
    <>
      <TooltipProvider delayDuration={50}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              className="flex cursor-pointer flex-col items-center"
              href="/dashboard"
            >
              <Home
                absoluteStrokeWidth
                aria-label="home-link-button"
                className="cursor-pointer"
              />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Dashboard</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <TooltipProvider delayDuration={50}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link className="flex flex-col items-center" href="/explore">
              <Search
                absoluteStrokeWidth
                aria-label="search-link-button"
                className="cursor-pointer"
              />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Explore</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <TooltipProvider delayDuration={50}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link className="flex flex-col items-center" href="/notifications">
              <Bell
                absoluteStrokeWidth
                aria-label="notifications-link-button"
                className="cursor-pointer"
              />
            </Link>
          </TooltipTrigger>
          <TooltipContent>Notifications</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </>
  );
}

// Dynamically rendered user profile section
async function DynamicUserProfile({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;

  const ciceroUser = user ? await getCiceroUser(user.id) : null;

  const avatarSizeClasses = size === 'lg' ? 'h-16 w-16' : 'h-8 w-8';
  const textSizeClasses = size === 'lg' ? 'text-lg font-medium' : '';

  if (!user) {
    return (
      <Button asChild>
        <Link href="/login">Log In</Link>
      </Button>
    );
  }

  return (
    <Link
      className={cn('flex items-center gap-4', size === 'lg' && 'flex-row')}
      href={`/users/${ciceroUser?.username}`}
    >
      <TooltipProvider delayDuration={50}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">
              <Avatar className={avatarSizeClasses}>
                <Image
                  src={
                    ciceroUser?.picture
                      ? ciceroUser.picture
                      : 'https://avatars.githubusercontent.com/u/56320635?v=4'
                  }
                  alt={ciceroUser?.username + '.png'}
                  className="cursor-pointer"
                  width={size === 'lg' ? 64 : 32}
                  height={size === 'lg' ? 64 : 32}
                />
                <AvatarFallback>
                  {ciceroUser?.username?.substring(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </span>
          </TooltipTrigger>
          <TooltipContent>My Profile</TooltipContent>
        </Tooltip>
      </TooltipProvider>
      {/* Conditionally render the username for the large version */}
      {size === 'lg' && (
        <div className="flex flex-col">
          <p className={textSizeClasses}>{ciceroUser?.username}</p>
          <p className="text-muted-foreground text-sm">View Profile</p>
        </div>
      )}
    </Link>
  );
}

export default async function Nav() {
  return (
    <nav className="flex h-25 w-full items-center justify-between md:h-20">
      <div className="flex w-fit">
        <Link href="/dashboard">
          <p className="font-display text-xl font-medium">PROSPECT PORTFOLIO</p>
        </Link>
      </div>

      {/* Desktop Navigation */}
      <div className="hidden w-2/3 items-center justify-between rounded-lg py-6 md:flex md:w-2/5 lg:w-1/4">
        <StaticNavLinks />
        <Suspense fallback={<Avatar />}>
          <DynamicUserProfile />
        </Suspense>
      </div>

      {/* Mobile Navigation */}
      <div className="flex md:hidden">
        <MobileNav>
          {/* This is the key pattern: we pass the async server component
              as a child to our client component. */}
          <Suspense fallback={<Avatar />}>
            <DynamicUserProfile size="lg" />
          </Suspense>
        </MobileNav>
      </div>
    </nav>
  );
}
