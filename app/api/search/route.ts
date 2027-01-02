import { search, searchParamsSchema } from '@/lib/search';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const limitParam = searchParams.get('limit');
  const parsed = searchParamsSchema.safeParse({
    query: searchParams.get('q') ?? '',
    limit:
      limitParam === null || limitParam === '' ? undefined : Number(limitParam),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  try {
    const results = await search(parsed.data);
    return NextResponse.json(results);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
}
