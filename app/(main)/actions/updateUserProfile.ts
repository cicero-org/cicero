'use server';
import { db } from '@/server/db';
import { users } from '@/server/db/schema/users';
import { updateUserFormSchema } from '@/lib/definitions';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function updateUserProfile(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { data: null, error: 'Unauthorized' };
  }

  const picture = formData.get('picture');
  const bio = formData.get('bio');
  const parsed = updateUserFormSchema.safeParse({
    display_name: formData.get('display_name'),
    picture: picture ? String(picture) : undefined,
    bio: bio ? String(bio) : null,
  });

  if (!parsed.success) {
    return {
      data: null,
      error: parsed.error.issues[0]?.message ?? 'Invalid profile',
    };
  }

  const userData = parsed.data;

  try {
    // Client-supplied ids are ignored. Only the signed-in user can be updated.
    const updatedUsers = await db
      .update(users)
      .set({
        display_name: userData.display_name,
        picture: userData.picture,
        bio: userData.bio,
      })
      .where(eq(users.id, session.user.id))
      .returning();

    if (updatedUsers.length === 0) {
      return { data: null, error: 'User not found' };
    }

    const updatedUser = updatedUsers[0];
    if (updatedUser.username) {
      revalidatePath(`/users/${updatedUser.username}`);
    }
    return { data: updatedUser, error: null };
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
}
