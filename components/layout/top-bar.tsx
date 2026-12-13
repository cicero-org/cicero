'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const SETTINGS_HREF = '/settings';

const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/explore', label: 'Explore' },
] as const;

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const menuItemClass =
  'min-h-11 cursor-pointer justify-between rounded-sm px-3 text-body! focus:bg-transparent focus:text-foreground focus:ring-2 focus:ring-inset focus:ring-ring';

type TopBarProps = {
  signedIn: boolean;
  username: string | null;
  displayName: string | null;
  picture: string | null;
  unreadCount: number;
};

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function avatarInitial(username: string | null, displayName: string | null) {
  const source = username?.trim() || displayName?.trim() || '';
  return source.slice(0, 1).toUpperCase() || '?';
}

export function TopBar({
  signedIn,
  username,
  displayName,
  picture,
  unreadCount,
}: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const unread = Number.isFinite(unreadCount)
    ? Math.max(0, Math.trunc(unreadCount))
    : 0;
  const profileHref = username ? `/users/${username}` : null;

  async function logOut() {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => router.push('/'),
      },
    });
  }

  return (
    <nav
      aria-label="Primary"
      className="border-foreground -mx-4 h-14 shrink-0 border-b px-4 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"
    >
      <div className="page-grid h-full items-center">
        <div className="col-span-4 flex min-w-0 items-center justify-between gap-2 md:col-span-8 lg:col-span-12">
          <Link
            href="/dashboard"
            className={cn(
              'font-display text-heading inline-flex min-h-11 shrink-0 items-center rounded-sm tracking-[-0.005em] whitespace-nowrap',
              focusRing,
            )}
          >
            Prospect Portfolio
          </Link>

          <div className="flex shrink-0 items-center gap-3.5 md:gap-6">
            {NAV_LINKS.map((link) => {
              const active = isCurrent(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'text-body text-muted-foreground hover:text-foreground inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm',
                    focusRing,
                  )}
                >
                  <span
                    className={cn(
                      'border-b-2 border-transparent pb-1',
                      active && 'border-foreground text-foreground',
                    )}
                  >
                    {link.label}
                  </span>
                </Link>
              );
            })}

            {signedIn ? (
              <AvatarMenu
                username={username}
                displayName={displayName}
                picture={picture}
                unread={unread}
                profileHref={profileHref}
                onLogOut={logOut}
              />
            ) : (
              <Link
                href="/login"
                className={cn(
                  'text-body text-foreground inline-flex min-h-11 items-center rounded-sm',
                  focusRing,
                )}
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function AvatarMenu({
  username,
  displayName,
  picture,
  unread,
  profileHref,
  onLogOut,
}: {
  username: string | null;
  displayName: string | null;
  picture: string | null;
  unread: number;
  profileHref: string | null;
  onLogOut: () => void;
}) {
  const label =
    unread > 0
      ? `Account menu, ${unread} unread notifications`
      : 'Account menu';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={label}
        data-unread={unread > 0 ? 'true' : 'false'}
        className={cn(
          'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full',
          focusRing,
        )}
      >
        <span className="relative inline-flex">
          <Avatar className="border-border-strong size-8 border">
            {picture ? <AvatarImage src={picture} alt="" /> : null}
            <AvatarFallback className="bg-muted text-muted-foreground text-xs font-medium">
              {avatarInitial(username, displayName)}
            </AvatarFallback>
          </Avatar>
          {unread > 0 ? (
            <span
              aria-hidden="true"
              className="bg-brand ring-background absolute -top-px -right-px size-2.5 rounded-full ring-2"
            />
          ) : null}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="border-border bg-popover w-56 p-1 shadow-none motion-reduce:animate-none"
      >
        {profileHref ? (
          <DropdownMenuItem asChild className={menuItemClass}>
            {/* Anchor, not next/link: the link wrapper breaks arrow-key movement. */}
            <a href={profileHref}>My profile</a>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild className={menuItemClass}>
          <a href="/notifications">
            <span>Notifications</span>
            {unread > 0 ? (
              <span className="num" aria-label={`${unread} unread`}>
                {unread}
              </span>
            ) : null}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={menuItemClass}>
          <a href={SETTINGS_HREF}>Settings</a>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem
          className={menuItemClass}
          onSelect={() => {
            void onLogOut();
          }}
        >
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
