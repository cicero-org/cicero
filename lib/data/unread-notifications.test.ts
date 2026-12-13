import { describe, expect, it } from 'vitest';
import { getUnreadNotificationCount } from '@/lib/data/unread-notifications';

describe('getUnreadNotificationCount', () => {
  it('returns 0 until a notifications store exists', () => {
    expect(getUnreadNotificationCount()).toBe(0);
  });
});
