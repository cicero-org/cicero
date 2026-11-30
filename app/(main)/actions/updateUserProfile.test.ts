import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession, returning, where, set, update, revalidatePath } =
  vi.hoisted(() => {
    const returning = vi.fn();
    const where = vi.fn(() => ({ returning }));
    const set = vi.fn(() => ({ where }));
    const update = vi.fn(() => ({ set }));
    return {
      getSession: vi.fn(),
      returning,
      where,
      set,
      update,
      revalidatePath: vi.fn(),
    };
  });

vi.mock('@/lib/auth', () => ({
  auth: {
    api: {
      getSession,
    },
  },
}));

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock('next/cache', () => ({
  revalidatePath,
}));

vi.mock('@/server/db', () => ({
  db: {
    update,
  },
}));

vi.mock('drizzle-orm', async () => {
  const actual = await vi.importActual<typeof import('drizzle-orm')>('drizzle-orm');
  return {
    ...actual,
    eq: vi.fn(actual.eq),
  };
});

import { eq } from 'drizzle-orm';
import { users } from '@/server/db/schema/users';
import { updateUserProfile } from './updateUserProfile';

function profileForm(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }
  return formData;
}

describe('updateUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    where.mockImplementation(() => ({ returning }));
    set.mockImplementation(() => ({ where }));
    update.mockImplementation(() => ({ set }));
  });

  it('returns unauthorized and does not write when there is no session', async () => {
    getSession.mockResolvedValue(null);

    const result = await updateUserProfile(
      profileForm({
        id: 'victim-id',
        display_name: 'Hacker',
        bio: 'pwned',
        picture: 'https://example.com/p.png',
      }),
    );

    expect(result).toEqual({ data: null, error: 'Unauthorized' });
    expect(update).not.toHaveBeenCalled();
  });

  it('updates the session user and ignores a forged id', async () => {
    getSession.mockResolvedValue({
      user: { id: 'user-me', username: 'me' },
    });
    returning.mockResolvedValue([
      { id: 'user-me', username: 'me', display_name: 'My Name' },
    ]);

    const result = await updateUserProfile(
      profileForm({
        id: 'victim-id',
        display_name: 'My Name',
        bio: 'hello',
        picture: 'https://example.com/me.png',
      }),
    );

    expect(result.error).toBeNull();
    expect(result.data).toMatchObject({ id: 'user-me' });
    expect(eq).toHaveBeenCalledWith(users.id, 'user-me');
    expect(eq).not.toHaveBeenCalledWith(users.id, 'victim-id');
    expect(set).toHaveBeenCalledWith({
      display_name: 'My Name',
      picture: 'https://example.com/me.png',
      bio: 'hello',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/users/me');
  });

  it('rejects invalid input without writing', async () => {
    getSession.mockResolvedValue({
      user: { id: 'user-me', username: 'me' },
    });

    const result = await updateUserProfile(
      profileForm({
        display_name: 'A',
        bio: 'hello',
      }),
    );

    expect(result.data).toBeNull();
    expect(result.error).toMatch(/at least 2/);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns not found when the session user row is missing', async () => {
    getSession.mockResolvedValue({
      user: { id: 'user-me', username: 'me' },
    });
    returning.mockResolvedValue([]);

    const result = await updateUserProfile(
      profileForm({
        display_name: 'My Name',
        bio: 'hello',
      }),
    );

    expect(result).toEqual({ data: null, error: 'User not found' });
    expect(eq).toHaveBeenCalledWith(users.id, 'user-me');
  });
});
