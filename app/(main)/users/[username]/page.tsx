import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import {
  Card,
  CardDescription,
  CardHeader,
  CardContent,
  CardTitle,
} from '@/components/ui/card';
import { UserSettings } from '@/components/profile/user-settings-dialog';
import { EditProfileDialog } from '@/components/profile/edit-profile-dialog';
import { fetchUserDataByUsername } from '@/lib/data/users';
import {
  isFollowing,
  getFollowerCount,
  getFollowingCount,
  isFollowedBy,
} from '@/lib/data/follows';
import Watchlist from '@/components/profile/watchlist';
import UserDialog from '@/components/profile/user-dialog';
import { FollowButton } from '@/components/profile/follow-button';
import { ProfileAbout } from '@/components/profile/profile-about';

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

  const defaultImage =
    'https://i.pinimg.com/originals/25/ee/de/25eedef494e9b4ce02b14990c9b5db2d.jpg';

  return (
    <>
      {/* <div className="flex w-full flex-col gap-2 md:flex-row"> */}
      <div className="flex h-fit w-full min-w-0 flex-col gap-2 md:grid md:grid-cols-8">
        <Card className="bg-card text-card-foreground col-span-1 flex w-full min-w-0 flex-col items-center justify-start gap-0 rounded-xl border shadow-xs md:col-span-3 lg:col-span-2">
          <CardHeader className="flex w-full min-w-0 flex-col items-center justify-center gap-0 pb-0">
            <div className="relative flex h-[125px] w-[125px]">
              <Image
                src={user.picture ?? defaultImage}
                alt={`${user.username}.png`}
                fill={true}
                priority={true}
                sizes="(max-width: 768px) 100vw, 250px"
                className="rounded-full object-cover"
              />
            </div>

            <div className="flex w-full min-w-0 flex-col items-start">
              <CardTitle className="w-full min-w-0 text-2xl wrap-break-word">
                {user.display_name}
              </CardTitle>
              <CardDescription className="w-full min-w-0 wrap-break-word">
                @{user.username}
              </CardDescription>
              <span
                className={`bg-muted text-muted-foreground mt-1 rounded-sm px-1.5 py-0.5 text-xs ${followsYou ? 'visible' : 'invisible'}`}
              >
                Follows you
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex w-full min-w-0 grow flex-col justify-evenly gap-4">
            <div className="flex min-w-0 flex-wrap gap-4 text-sm wrap-break-word">
              <span>
                <span className="num font-semibold">{followerCount}</span>{' '}
                <span className="text-muted-foreground">Followers</span>
              </span>
              <span>
                <span className="num font-semibold">{followingCount}</span>{' '}
                <span className="text-muted-foreground">Following</span>
              </span>
            </div>
            <ProfileAbout user={user} />
            {viewingOwnProfile ? (
              <div className="flex min-w-0 justify-between gap-1">
                <EditProfileDialog user={user} />
                <UserSettings user={user} />
              </div>
            ) : (
              <div className="flex min-w-0 justify-between gap-1">
                <FollowButton
                  followeeId={user.id}
                  initialIsFollowing={isFollowingUser}
                />
                <UserDialog user={user} />
              </div>
            )}
          </CardContent>
        </Card>

        <Watchlist />
      </div>
    </>
  );
}
