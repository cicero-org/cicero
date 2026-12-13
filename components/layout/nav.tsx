import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { getUnreadNotificationCount } from '@/lib/data/unread-notifications';
import { TopBar } from '@/components/layout/top-bar';

export default async function Nav() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;

  return (
    <TopBar
      signedIn={Boolean(user)}
      username={user?.username ?? null}
      displayName={user?.name ?? null}
      picture={user?.image ?? null}
      unreadCount={user ? getUnreadNotificationCount() : 0}
    />
  );
}
