import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SEARCH_LIMIT_MAX, SEARCH_QUERY_MAX_LENGTH } from '@/lib/search';

const { search } = vi.hoisted(() => ({
  search: vi.fn(),
}));

vi.mock('@/server/db', () => ({ db: {} }));

vi.mock('@/lib/search', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/search')>();
  return {
    ...actual,
    search,
  };
});

import { GET } from './route';

function searchRequest(query: string): NextRequest {
  return new NextRequest(`http://localhost/api/search${query}`);
}

describe('GET /api/search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    search.mockResolvedValue({ query: 'curry', results: [] });
  });

  it('returns results for a valid query', async () => {
    const response = await GET(searchRequest('?q=curry&limit=20'));

    expect(response.status).toBe(200);
    expect(search).toHaveBeenCalledWith({ query: 'curry', limit: 20 });
  });

  it('rejects a limit above the max', async () => {
    const response = await GET(
      searchRequest(`?q=curry&limit=${SEARCH_LIMIT_MAX + 1}`),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid input' });
    expect(search).not.toHaveBeenCalled();
  });

  it('rejects an oversized limit', async () => {
    const response = await GET(searchRequest('?q=curry&limit=100000'));

    expect(response.status).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });

  it('rejects a query longer than the max length', async () => {
    const query = 'a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1);
    const response = await GET(
      searchRequest(`?q=${encodeURIComponent(query)}`),
    );

    expect(response.status).toBe(400);
    expect(search).not.toHaveBeenCalled();
  });

  it('accepts a query at the max length', async () => {
    const query = 'a'.repeat(SEARCH_QUERY_MAX_LENGTH);
    const response = await GET(
      searchRequest(`?q=${encodeURIComponent(query)}`),
    );

    expect(response.status).toBe(200);
    expect(search).toHaveBeenCalledWith({ query, limit: undefined });
  });
});
