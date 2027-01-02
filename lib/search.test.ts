import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/db', () => ({ db: {} }));

import {
  SEARCH_LIMIT_MAX,
  SEARCH_QUERY_MAX_LENGTH,
  searchParamsSchema,
} from '@/lib/search';

describe('searchParamsSchema', () => {
  it('accepts a query and optional limit within the caps', () => {
    expect(
      searchParamsSchema.parse({ query: '  curry  ', limit: SEARCH_LIMIT_MAX }),
    ).toEqual({ query: 'curry', limit: SEARCH_LIMIT_MAX });
  });

  it('rejects a limit above the max', () => {
    expect(
      searchParamsSchema.safeParse({
        query: 'curry',
        limit: SEARCH_LIMIT_MAX + 1,
      }).success,
    ).toBe(false);
  });

  it('rejects a query longer than the max length', () => {
    expect(
      searchParamsSchema.safeParse({
        query: 'a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1),
      }).success,
    ).toBe(false);
  });
});
