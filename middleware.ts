import { neon } from '@neondatabase/serverless';
import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, NextRequest } from 'next/server';
import { loginHref } from '@/lib/auth-redirect';

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/login/agent',
  '/about-us',
  '/learn',
  '/blog',
  '/error',
  '/robots.txt',
  '/sitemap.xml',
  '/explore',
  '/player-not-found',
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname.startsWith('/blog/')) return true;
  if (pathname.startsWith('/explore/')) return true;
  if (pathname.startsWith('/players/')) return true;
  if (pathname.startsWith('/users/')) return true;
  return false;
}

/** Private surfaces and mutating APIs — redirect to login when signed out. */
function isAuthedAppPath(pathname: string): boolean {
  return (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/onboarding') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/notifications') ||
    pathname.startsWith('/api/')
  );
}

const PUBLIC_API_PREFIXES = [
  '/api/auth/',
  '/api/uploadthing',
  '/api/search',
];

const PLAYER_PATH = /^\/players\/([^/]+)$/;
const MISSING_PLAYER_PATH = '/player-not-found';

function playerIdFromPath(pathname: string): number | null | undefined {
  const match = pathname.match(PLAYER_PATH);
  if (!match?.[1]) return undefined;
  const playerId = Number(match[1]);
  return Number.isInteger(playerId) ? playerId : null;
}

function missingPlayerResponse(req: NextRequest) {
  // The player page streams notFound() after the status is already 200.
  return NextResponse.rewrite(new URL(MISSING_PLAYER_PATH, req.url), {
    status: 404,
  });
}

async function playerRowExists(id: number): Promise<boolean> {
  const databaseUrl = process.env.DRIZZLE_DATABASE_URL;
  if (!databaseUrl) return true;
  const sql = neon(databaseUrl);
  const rows = await sql`SELECT id FROM players WHERE id = ${id} LIMIT 1`;
  return rows.length > 0;
}

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_API_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const playerId = playerIdFromPath(pathname);
  if (playerId === null) return missingPlayerResponse(req);
  if (typeof playerId === 'number') {
    try {
      if (!(await playerRowExists(playerId))) return missingPlayerResponse(req);
    } catch {
      console.error('Player lookup failed');
    }
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (pathname === '/dev/ui') {
    if (process.env.NODE_ENV === 'production') {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(req);
  if (!sessionCookie) {
    if (isAuthedAppPath(pathname)) {
      const next = `${pathname}${req.nextUrl.search}`;
      return NextResponse.redirect(new URL(loginHref(next), req.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // txt and xml stay outside auth so /robots.txt and /sitemap.xml are not sent to /login.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml)).*)',
  ],
};
