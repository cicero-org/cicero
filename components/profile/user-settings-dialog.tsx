'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MoreVertical } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { User } from '@/lib/definitions';
import { EditProfileDialog } from '@/components/profile/edit-profile-dialog';
import { ModeToggle } from '@/components/theme/dark-mode-toggle';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const menuItemClass =
  'min-h-11 cursor-pointer rounded-sm px-3 text-body! transition-[background-color,color] duration-100 ease focus:bg-secondary focus:text-foreground';

const logOutItemClass =
  'min-h-11 cursor-pointer rounded-sm px-3 text-body! transition-[background-color,color] duration-100 ease focus:bg-down-soft focus:text-down';

export function UserSettings({
  user,
  className,
}: {
  user: User;
  className?: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  async function onLogOut() {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => router.push('/'),
      },
    });
  }

  return (
    <>
      <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          type="button"
          aria-label="Profile menu"
          aria-expanded={menuOpen}
          className={cn(
            'text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            className,
          )}
        >
          <MoreVertical className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="border-border bg-popover w-56 p-1 shadow-none motion-reduce:animate-none"
        >
          <DropdownMenuItem
            className={menuItemClass}
            onSelect={() => {
              setEditOpen(true);
            }}
          >
            Edit profile
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-border" />
          <div className="flex min-h-11 items-center justify-between gap-3 px-3 py-1.5">
            <span className="text-body text-foreground">Appearance</span>
            <ModeToggle />
          </div>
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

      <EditProfileDialog
        user={user}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  );
}
