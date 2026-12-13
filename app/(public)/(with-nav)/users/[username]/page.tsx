import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { fetchUserDataByUsername } from '@/lib/data/users';
import {
  isFollowing,
  getFollowerCount,
  getFollowingCount,
  isFollowedBy,
} from '@/lib/data/follows';
import { ProfileView } from '@/components/profile/profile-view';

export default async function Page({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [session, user] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    fetchUserDataByUsername(username),
  ]);
  const loggedInUser = session?.user;

  if (!user) return notFound();

  const viewingOwnProfile = loggedInUser?.id === user.id;

  const [isFollowingUser, followerCount, followingCount, followsYou] =
    await Promise.all([
      loggedInUser && !viewingOwnProfile
        ? isFollowing(loggedInUser.id, user.id)
        : Promise.resolve(false),
      getFollowerCount(user.id),
      getFollowingCount(user.id),
      loggedInUser && !viewingOwnProfile
        ? isFollowedBy(user.id, loggedInUser.id)
        : Promise.resolve(false),
    ]);

  return (
    <ProfileView
      user={user}
      viewingOwnProfile={viewingOwnProfile}
      isFollowingUser={isFollowingUser}
      followerCount={followerCount}
      followingCount={followingCount}
      followsYou={followsYou}
      signedIn={Boolean(loggedInUser)}
    />
  );
}
