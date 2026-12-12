import {
  Card,
  CardHeader,
  CardContent,
  CardDescription,
  CardTitle,
} from '@/components/ui/card';
import Image from 'next/image';
import { EditProfileDialog } from '@/components/profile/edit-profile-dialog';
import { UserSettings } from '@/components/profile/user-settings-dialog';
import React from 'react';
import { FollowButton } from '@/components/profile/follow-button';
import UserDialog from '@/components/profile/user-dialog';
import { User } from '@/lib/definitions';

const UserDetailStatic = ({
  user,
  loggedInUser,
  defaultImage,
  isFollowing = false,
  followerCount = 0,
  followingCount = 0,
  followsYou = false,
}: {
  user: User;
  loggedInUser?: { id: string };
  defaultImage: string;
  isFollowing?: boolean;
  followerCount?: number;
  followingCount?: number;
  followsYou?: boolean;
}) => {
  return (
    <Card className="bg-card text-card-foreground col-span-1 flex w-full flex-col items-center justify-start gap-0 rounded-xl border shadow-xs md:col-span-3 lg:col-span-2">
      <CardHeader className="flex w-full flex-col items-center justify-center gap-0 pb-0">
        <div className="relative flex h-[150px] w-[150px]">
          <Image
            src={user.picture ?? defaultImage}
            alt={`${user.username}.png`}
            fill={true}
            priority={true}
            sizes="(max-width: 768px) 100vw, 250px"
            className="rounded-full object-cover"
          />
        </div>

        <div className="flex w-full flex-col items-start">
          <CardTitle className="font-display text-2xl">
            {user.display_name}
          </CardTitle>
          <CardDescription>@{user.username}</CardDescription>
          <span className={`mt-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground ${followsYou ? 'visible' : 'invisible'}`}>
            Follows you
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex w-full grow flex-col justify-center gap-3">
        <div className="flex gap-4 text-sm">
          <span>
            <span className="num">{followerCount}</span>{' '}
            <span className="text-muted-foreground">Followers</span>
          </span>
          <span>
            <span className="num">{followingCount}</span>{' '}
            <span className="text-muted-foreground">Following</span>
          </span>
        </div>
        {user.id === loggedInUser?.id ? (
          <div className="flex justify-between gap-1">
            <EditProfileDialog user={user} />
            <UserSettings user={user} />
          </div>
        ) : (
          <div className="flex justify-between gap-1">
            <FollowButton followeeId={user.id} initialIsFollowing={isFollowing} />
            <UserDialog user={user} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default UserDetailStatic;
