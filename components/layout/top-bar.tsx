'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { MorphMenuIcon } from '@/components/layout/morph-menu-icon';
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

/** App destinations — signed-in primary nav. */
const APP_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/explore', label: 'Explore' },
] as const;

/** Marketing — signed-in hamburger “more”. */
const MARKETING_LINKS = [
  { href: '/learn', label: 'Learn' },
  { href: '/blog', label: 'Blog' },
  { href: '/about-us', label: 'About' },
] as const;

/** Browse + marketing — signed-out primary nav. */
const SITE_LINKS = [
  { href: '/explore', label: 'Explore' },
  ...MARKETING_LINKS,
] as const;

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const menuItemClass =
  'min-h-11 cursor-pointer justify-between rounded-sm px-3 text-body! transition-[background-color,color] duration-100 ease focus:bg-secondary focus:text-foreground';

const logOutItemClass =
  'min-h-11 cursor-pointer justify-between rounded-sm px-3 text-body! transition-[background-color,color] duration-100 ease focus:bg-down-soft focus:text-down';

type NavLink = (typeof APP_LINKS)[number] | (typeof SITE_LINKS)[number];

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

/** Landing already has an Explore CTA in the hero — omit it from the top nav there. */
function siteLinksForPath(pathname: string): readonly NavLink[] {
  if (pathname === '/') {
    return SITE_LINKS.filter((link) => link.href !== '/explore');
  }
  return SITE_LINKS;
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
  const desktopLinks: readonly NavLink[] = signedIn
    ? APP_LINKS
    : siteLinksForPath(pathname);
  const homeHref = signedIn ? '/dashboard' : '/';
  const signInActive = isCurrent(pathname, '/login');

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
      className="border-border bg-background/95 sticky top-0 z-40 shrink-0 border-b pt-[env(safe-area-inset-top,0px)] backdrop-blur-xs"
      style={{
        marginLeft: 'calc(-1 * var(--page-inline-start, 1rem))',
        marginRight: 'calc(-1 * var(--page-inline-end, 1rem))',
        paddingLeft: 'var(--page-inline-start, 1rem)',
        paddingRight: 'var(--page-inline-end, 1rem)',
      }}
    >
      {/* Fixed 3.5rem row under the safe-area inset so links stay vertically centered. */}
      <div className="page-grid h-14 items-center">
        <div className="col-span-4 flex h-14 min-w-0 items-center justify-between gap-2 md:col-span-8 lg:col-span-12">
          <Link
            href={homeHref}
            className={cn(
              'font-display text-heading inline-flex min-h-11 shrink-0 items-center rounded-sm tracking-[-0.005em] whitespace-nowrap',
              focusRing,
            )}
          >
            Prospect Portfolio
          </Link>

          <div className="flex shrink-0 items-center gap-1 md:gap-6">
            {/* Desktop primary links; mobile uses the hamburger for both auth states. */}
            <div className="hidden items-center gap-6 md:flex">
              {desktopLinks.map((link) => {
                const active = isCurrent(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'text-body inline-flex min-h-11 items-center justify-center rounded-sm transition-[color] duration-100 ease',
                      active
                        ? 'text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                      focusRing,
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            {!signedIn ? (
              <Link
                href="/login"
                aria-current={signInActive ? 'page' : undefined}
                className={cn(
                  'border-border-strong text-foreground hover:bg-secondary hidden h-9 items-center rounded-md border px-3.5 text-body font-medium transition-[background-color,color] duration-100 ease md:inline-flex',
                  focusRing,
                )}
              >
                Sign in
              </Link>
            ) : null}

            <NavMenu
              pathname={pathname}
              signedIn={signedIn}
              username={username}
              displayName={displayName}
              picture={picture}
              unread={unread}
              profileHref={profileHref}
              onLogOut={logOut}
            />

            {signedIn ? (
              <AvatarMenu
                username={username}
                displayName={displayName}
                picture={picture}
                unread={unread}
                profileHref={profileHref}
                onLogOut={logOut}
              />
            ) : null}
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavMenu({
  pathname,
  signedIn,
  username,
  displayName,
  picture,
  unread,
  profileHref,
  onLogOut,
}: {
  pathname: string;
  signedIn: boolean;
  username: string | null;
  displayName: string | null;
  picture: string | null;
  unread: number;
  profileHref: string | null;
  onLogOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const primaryLinks: readonly NavLink[] = signedIn
    ? APP_LINKS
    : siteLinksForPath(pathname);
  const triggerLabel = open
    ? 'Close navigation menu'
    : signedIn && unread > 0
      ? `Open navigation menu, ${unread} unread notifications`
      : 'Open navigation menu';

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        type="button"
        aria-label={triggerLabel}
        aria-expanded={open}
        data-unread={signedIn && unread > 0 ? 'true' : 'false'}
        className="text-foreground inline-flex size-11 shrink-0 items-center justify-center rounded-sm outline-none md:hidden"
      >
        <span className="relative inline-flex">
          <MorphMenuIcon open={open} />
          {signedIn && unread > 0 ? (
            <span
              aria-hidden="true"
              className="bg-brand ring-background absolute -top-0.5 -right-0.5 size-2 rounded-full ring-2"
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
        {primaryLinks.map((link) => {
          const active = isCurrent(pathname, link.href);
          return (
            <DropdownMenuItem
              key={link.href}
              asChild
              className={menuItemClass}
            >
              <a
                href={link.href}
                aria-current={active ? 'page' : undefined}
              >
                {link.label}
              </a>
            </DropdownMenuItem>
          );
        })}

        {signedIn ? (
          <>
            <DropdownMenuSeparator className="bg-border" />
            {profileHref ? (
              <DropdownMenuItem asChild className={menuItemClass}>
                {/* Anchor, not next/link: the link wrapper breaks arrow-key movement. */}
                <a href={profileHref}>
                  <span>My profile</span>
                  <Avatar className="border-border-strong size-6 border">
                    {picture ? <AvatarImage src={picture} alt="" /> : null}
                    <AvatarFallback className="bg-muted text-muted-foreground text-[10px] font-medium">
                      {avatarInitial(username, displayName)}
                    </AvatarFallback>
                  </Avatar>
                </a>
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
            {MARKETING_LINKS.map((link) => {
              const active = isCurrent(pathname, link.href);
              return (
                <DropdownMenuItem
                  key={link.href}
                  asChild
                  className={menuItemClass}
                >
                  <a
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                  >
                    {link.label}
                  </a>
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              className={logOutItemClass}
              onSelect={() => {
                void onLogOut();
              }}
            >
              Log out
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem asChild className={menuItemClass}>
              <a href="/login">Sign in</a>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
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
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        type="button"
        aria-label={label}
        data-unread={unread > 0 ? 'true' : 'false'}
        className="relative hidden size-11 shrink-0 items-center justify-center rounded-full outline-none md:inline-flex"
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
          className={logOutItemClass}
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
