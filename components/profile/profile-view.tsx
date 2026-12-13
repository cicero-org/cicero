import Image from 'next/image';
import { EditProfileDialog } from '@/components/profile/edit-profile-dialog';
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
};

export function ProfileView({
  user,
  viewingOwnProfile,
  isFollowingUser,
  followerCount,
  followingCount,
  followsYou,
}: ProfileViewProps) {
  const bio = user.bio?.trim() || null;
  const favoriteTeam = user.favorite_team?.trim() || null;

  return (
    <div className="flex flex-col gap-8 py-6 md:gap-10 md:py-8 lg:gap-12 lg:py-10">
      {/* Profile header — 12 / 8 / 4 */}
      <section aria-label="Profile header" className="page-grid">
        <div className="border-border col-span-4 border-b pb-5 md:col-span-8 lg:col-span-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-6">
            <div className="flex min-w-0 items-start gap-4">
              <div className="border-border-strong relative size-16 shrink-0 overflow-hidden rounded-full border sm:size-20 md:size-24">
                <Image
                  src={user.picture ?? DEFAULT_IMAGE}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="96px"
                  priority
                />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <h1 className="font-display text-title text-foreground lg:text-display lg:leading-[1.05]">
                  {user.display_name || user.username}
                </h1>
                <p className="text-body text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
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
                <p className="text-body mt-2 flex flex-wrap gap-x-4 gap-y-1">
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
                  <p className="text-body text-foreground mt-3 max-w-[48ch]">
                    {bio}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex w-full shrink-0 items-center gap-2 md:w-auto">
              {viewingOwnProfile ? (
                <>
                  <EditProfileDialog user={user} className="flex-1 md:flex-none" />
                  <UserSettings user={user} />
                </>
              ) : (
                <>
                  <FollowButton
                    followeeId={user.id}
                    initialIsFollowing={isFollowingUser}
                    className="flex-1 md:flex-none"
                  />
                  <UserDialog user={user} />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Return % chart (8) + Record (4) */}
      <section
        aria-label="Record and return"
        className="page-grid items-start gap-y-8"
      >
        <div className="col-span-4 md:col-span-8 lg:col-span-8">
          <span className="eyebrow text-muted-foreground">Return</span>
          <h2 className="font-display text-heading text-foreground mt-1 italic">
            Portfolio return %
          </h2>
          <div
            className="border-border bg-muted/40 mt-4 flex min-h-[180px] items-center justify-center rounded-md border border-dashed"
            role="img"
            aria-label="Return percentage chart placeholder"
          >
            <p className="text-body text-muted-foreground max-w-[36ch] px-4 text-center">
              Return history shows as percentages once this scout starts
              trading. No dollar amounts on public profiles.
            </p>
          </div>
        </div>

        <aside className="col-span-4 md:col-span-8 lg:col-span-4">
          <span className="eyebrow text-muted-foreground">Record</span>
          <h2 className="font-display text-heading text-foreground mt-1 italic">
            Hit rate &amp; best calls
          </h2>
          <dl className="mt-4 flex flex-col gap-4">
            <div className="border-border border-t pt-3">
              <dt className="eyebrow text-muted-foreground">Hit rate</dt>
              <dd className="num text-foreground mt-1 text-2xl leading-none">
                —
              </dd>
            </div>
            <div className="border-border border-t pt-3">
              <dt className="eyebrow text-muted-foreground">Best call</dt>
              <dd className="text-body text-muted-foreground mt-1">
                Coming soon — top picks by return %.
              </dd>
            </div>
            <div className="border-border border-t pt-3">
              <dt className="eyebrow text-muted-foreground">Calls tracked</dt>
              <dd className="num text-foreground mt-1 text-2xl leading-none">
                0
              </dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Public holdings — % of portfolio only */}
      <section aria-label="Public holdings" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Holdings</span>
          <h2 className="font-display text-heading text-foreground mt-1 italic">
            Public portfolio
          </h2>
          <p className="text-body text-muted-foreground mt-2 max-w-[65ch]">
            Share of portfolio only — never dollars.
          </p>

          <div className="border-border mt-4 overflow-x-auto border-t">
            <table className="w-full min-w-[280px] text-left">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-xs tracking-[0.06em] uppercase">
                  <th className="py-2 pr-3 font-medium">Player</th>
                  <th className="py-2 pr-3 font-medium">Team</th>
                  <th className="py-2 text-right font-medium">Portfolio %</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={3}
                    className="text-body text-muted-foreground py-6"
                  >
                    No public holdings yet. Positions will list here as a % of
                    this scout&apos;s portfolio when trading ships.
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
