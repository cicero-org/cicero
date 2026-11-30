'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function revalidateUserProfile(username: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  const sessionUsername = session?.user?.username;
  if (!sessionUsername || username !== sessionUsername) return;
  revalidatePath(`/users/${sessionUsername}`);
}
