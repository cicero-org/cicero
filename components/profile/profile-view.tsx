import Image from 'next/image';
import { UserSettings } from '@/components/profile/user-settings-dialog';
import UserDialog from '@/components/profile/user-dialog';
import { FollowButton } from '@/components/profile/follow-button';
import type { User } from '@/lib/definitions';

const DEFAULT_IMAGE =
  'https://i.pinimg.com/originals/25/ee/de/25eedef494e9b4ce02b14990c9b5db2d.jpg';

type ProfileViewProps = {
  user: User;
  viewingOwnProfile: boolean;
  isFollowingUser: boolean;
  followerCount: number;
  followingCount: number;
  followsYou: boolean;
  signedIn?: boolean;
};

export function ProfileView({
  user,
  viewingOwnProfile,
  isFollowingUser,
  followerCount,
  followingCount,
  followsYou,
  signedIn = true,
}: ProfileViewProps) {
  const bio = user.bio?.trim() || null;
  const favoriteTeam = user.favorite_team?.trim() || null;

  return (
    <div className="flex flex-col gap-5 py-4 md:gap-6 md:py-5 lg:gap-6 lg:py-6">
      {/* Profile header — 12 / 8 / 4 */}
      <section aria-label="Profile header" className="page-grid">
        <div className="border-border col-span-4 border-b pb-4 md:col-span-8 lg:col-span-12">
          <div className="flex items-start justify-between gap-3 md:gap-6">
            <div className="flex min-w-0 items-start gap-3 md:gap-4">
              <div className="border-border-strong relative size-16 shrink-0 overflow-hidden rounded-full border md:size-32">
                <Image
                  src={user.picture ?? DEFAULT_IMAGE}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 767px) 64px, 128px"
                  priority
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-title text-foreground leading-[1.15]">
                  {user.display_name || user.username}
                </h1>
                <p className="text-body text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>@{user.username}</span>
                  {favoriteTeam ? (
                    <>
                      <span aria-hidden="true" className="text-border-strong">
                        ·
                      </span>
                      <span>{favoriteTeam}</span>
                    </>
                  ) : null}
                  {followsYou ? (
                    <span className="bg-muted text-muted-foreground rounded-sm px-1.5 py-0.5 text-xs">
                      Follows you
                    </span>
                  ) : null}
                </p>
                <p className="text-body mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>
                    <span className="num text-foreground">{followerCount}</span>{' '}
                    <span className="text-muted-foreground">Followers</span>
                  </span>
                  <span>
                    <span className="num text-foreground">{followingCount}</span>{' '}
                    <span className="text-muted-foreground">Following</span>
                  </span>
                </p>
                {bio ? (
                  <p className="text-body text-foreground mt-2 line-clamp-2 max-w-[52ch]">
                    {bio}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start">
              {viewingOwnProfile ? (
                <UserSettings user={user} />
              ) : (
                <>
                  <FollowButton
                    followeeId={user.id}
                    initialIsFollowing={isFollowingUser}
                    signedIn={signedIn}
                    returnTo={`/users/${user.username}`}
                  />
                  {signedIn ? <UserDialog user={user} /> : null}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Return % chart (8) + Record (4) */}
      <section
        aria-label="Record and return"
        className="page-grid items-start gap-y-5"
      >
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <span className="eyebrow text-muted-foreground">Return</span>
          <h2 className="font-display text-heading text-foreground mt-0.5 italic">
            Portfolio return %
          </h2>
          <div
            className="border-border bg-muted/40 mt-3 flex min-h-[120px] items-center justify-center rounded-md border border-dashed md:min-h-[140px]"
            role="img"
            aria-label="Return percentage chart placeholder"
          >
            <p className="text-body text-muted-foreground max-w-[32ch] px-4 text-center text-sm">
              Return % once trading starts.
            </p>
          </div>
        </div>

        <aside className="col-span-4 md:col-span-8 lg:col-span-4">
          <span className="eyebrow text-muted-foreground">Record</span>
          <h2 className="font-display text-heading text-foreground mt-0.5 italic">
            Hit rate &amp; best calls
          </h2>
          <dl className="mt-3 flex flex-col gap-2.5">
            <div className="border-border border-t pt-2">
              <dt className="eyebrow text-muted-foreground">Hit rate</dt>
              <dd className="num text-foreground mt-0.5 text-xl leading-none">
                —
              </dd>
            </div>
            <div className="border-border border-t pt-2">
              <dt className="eyebrow text-muted-foreground">Best call</dt>
              <dd className="text-muted-foreground mt-0.5 text-sm">—</dd>
            </div>
            <div className="border-border border-t pt-2">
              <dt className="eyebrow text-muted-foreground">Calls tracked</dt>
              <dd className="num text-foreground mt-0.5 text-xl leading-none">
                0
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Public holdings — % of portfolio only */}
      <section aria-label="Public holdings" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <span className="eyebrow text-muted-foreground">Holdings</span>
              <h2 className="font-display text-heading text-foreground mt-0.5 italic">
                Public portfolio
              </h2>
            </div>
            <p className="text-muted-foreground text-xs">% of portfolio only</p>
          </div>

          <div className="border-border mt-3 overflow-x-auto border-t">
            <table className="w-full min-w-[280px] text-left">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-xs tracking-[0.06em] uppercase">
                  <th className="py-1.5 pr-3 font-medium">Player</th>
                  <th className="py-1.5 pr-3 font-medium">Team</th>
                  <th className="py-1.5 text-right font-medium">Portfolio %</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={3}
                    className="text-muted-foreground py-3 text-sm"
                  >
                    No public holdings yet.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
