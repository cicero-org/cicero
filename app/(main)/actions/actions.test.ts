import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getSession, revalidatePath } = vi.hoisted(() => ({
  getSession: vi.fn(),
  revalidatePath: vi.fn(),
}));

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

import { revalidateUserProfile } from './actions';

describe('revalidateUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does nothing without a session', async () => {
    getSession.mockResolvedValue(null);

    await revalidateUserProfile('anyone');

    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('does not revalidate another user profile', async () => {
    getSession.mockResolvedValue({
      user: { id: 'user-me', username: 'me' },
    });

    await revalidateUserProfile('someone-else');

    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('revalidates only the signed-in user profile', async () => {
    getSession.mockResolvedValue({
      user: { id: 'user-me', username: 'me' },
    });

    await revalidateUserProfile('me');

    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith('/users/me');
  });
});
