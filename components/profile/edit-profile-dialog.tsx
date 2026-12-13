'use client';

import { User } from '@/lib/definitions';
import { updateUserFormSchema } from '@/lib/definitions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormDescription,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { updateUserProfile } from '@/app/(main)/actions/updateUserProfile';
import { useEffect, useState } from 'react';
import { CustomUpload } from '@/components/profile/custom-upload';
import { revalidateUserProfile } from '@/app/(main)/actions/actions';
import { useRouter } from 'next/navigation';

export function EditProfileDialog({
  user,
  open,
  onOpenChange,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [newProfileImageUrl, setNewProfileImageUrl] = useState<
    string | undefined
  >(undefined);

  const form = useForm<z.infer<typeof updateUserFormSchema>>({
    resolver: zodResolver(updateUserFormSchema),
    defaultValues: {
      display_name: user.display_name || '',
      picture: user.picture || undefined,
      bio: user.bio || '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      display_name: user.display_name || '',
      picture: user.picture || undefined,
      bio: user.bio || '',
    });
    setNewProfileImageUrl(undefined);
  }, [open, user.display_name, user.picture, user.bio, form]);

  async function onSubmit(values: z.infer<typeof updateUserFormSchema>) {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      formData.append(
        key,
        value !== null && value !== undefined ? String(value) : '',
      );
    });

    if (newProfileImageUrl) {
      formData.append('picture', newProfileImageUrl);
    }

    const result = await updateUserProfile(formData);
    if (result.error) {
      form.setError('root', { message: result.error });
      return;
    }

    onOpenChange(false);
    router.refresh();
  }

  const handleUploadComplete = async (url: string) => {
    setNewProfileImageUrl(url);
    form.setValue('picture', url, { shouldValidate: true, shouldDirty: true });
    if (user.username) {
      await revalidateUserProfile(user.username);
    }
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border gap-0 p-0 text-start sm:max-w-md">
        <DialogHeader className="border-border space-y-1 border-b px-6 py-5 text-start">
          <p className="eyebrow text-muted-foreground">Profile</p>
          <DialogTitle className="font-display text-title text-foreground">
            Edit profile
          </DialogTitle>
          <DialogDescription className="text-body text-muted-foreground">
            Update how you appear to other scouts.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 px-6 py-5">
          <div className="flex flex-col items-center gap-2">
            <CustomUpload
              currentImageUrl={newProfileImageUrl || user.picture}
              altText={`${user.username || 'User'}'s profile picture`}
              onUploadComplete={handleUploadComplete}
              size="sm"
            />
            <p className="text-muted-foreground text-xs">
              Tap the photo to replace it
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex w-full flex-col gap-5"
            >
              <FormField
                control={form.control}
                name="display_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display name</FormLabel>
                    <FormControl>
                      <Input placeholder="Best GM" {...field} />
                    </FormControl>
                    <FormDescription>
                      Shown on your public profile.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Tell people a little about yourself…"
                        className="min-h-[96px] resize-none"
                        maxLength={160}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormDescription>
                      <span className="num">{field.value?.length ?? 0}</span>
                      /160
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.formState.errors.root?.message ? (
                <p className="text-destructive text-sm font-medium">
                  {form.formState.errors.root.message}
                </p>
              ) : null}

              <div className="border-border flex gap-2 border-t pt-5">
                <Button
                  variant="outline"
                  type="button"
                  className="flex-1"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={form.formState.isSubmitting}
                >
                  Save
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
