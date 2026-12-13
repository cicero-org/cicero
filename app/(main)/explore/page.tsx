import { fetchExploreData } from '@/lib/data/explore';
import { ExploreView } from '@/components/explore/explore-view';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const data = await fetchExploreData();
  return <ExploreView data={data} />;
}
