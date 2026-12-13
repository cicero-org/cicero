import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { getUnreadNotificationCount } from '@/lib/data/unread-notifications';
import { getUserById } from '@/lib/data/users';
import { TopBar } from '@/components/layout/top-bar';

export default async function Nav() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  // Session `image` can lag behind `users.picture` after onboarding / profile edits.
  const dbUser = user?.id ? await getUserById(user.id) : null;

  return (
    <TopBar
      signedIn={Boolean(user)}
      username={dbUser?.username ?? user?.username ?? null}
      displayName={dbUser?.display_name ?? user?.name ?? null}
      picture={dbUser?.picture ?? user?.image ?? null}
      unreadCount={user ? getUnreadNotificationCount() : 0}
    />
  );
}
