import { CopyProfile } from '@/components/profile/copy-profile';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { MoreVertical, ShieldX } from 'lucide-react';
import { User } from '@/lib/definitions';
import { cn } from '@/lib/utils';

export default function UserDialog({
  user,
  className,
}: {
  user: User;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          'border-input bg-background text-foreground ring-offset-background hover:bg-secondary/50 hover:text-secondary-foreground focus-visible:ring-ring inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md border text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50',
          className,
        )}
        aria-label="More actions"
      >
        <MoreVertical />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="">{user.username}'s Account</DialogTitle>
          <DialogDescription>Share or Block.</DialogDescription>
          <div className="grid w-full gap-4 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col items-start">
                <Label htmlFor="share" className="mb-1 text-right">
                  Share
                </Label>
                <p className="text-muted-foreground text-xs">
                  Copy link to {user.username}'s profile.
                </p>
              </div>
              <CopyProfile profile={user.username} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col items-start">
                <Label htmlFor="block" className="mb-1 text-right">
                  Block
                </Label>
                <p className="text-muted-foreground text-xs">Block this account.</p>
              </div>
              <Button variant={'outline'}>
                <ShieldX />
              </Button>
            </div>
          </div>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
