import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import {
  buildDevPreviewHoldings,
  fetchDashboardData,
} from '@/lib/data/dashboard';
import { DashboardView } from '@/components/dashboard/dashboard-view';

export const dynamic = 'force-dynamic';

type DashboardPageProps = {
  searchParams: Promise<{ preview?: string }>;
};

export default async function Page({ searchParams }: DashboardPageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/login');

  const params = await searchParams;
  const baseData = await fetchDashboardData(session.user.id);

  const isDevHoldingsPreview =
    process.env.NODE_ENV !== 'production' &&
    params.preview === 'holdings' &&
    baseData.holdings.length === 0;

  const data = isDevHoldingsPreview
    ? buildDevPreviewHoldings(baseData)
    : baseData;

  return <DashboardView data={data} isPreview={isDevHoldingsPreview} />;
}
