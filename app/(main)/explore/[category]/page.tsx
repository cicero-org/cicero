import { notFound } from 'next/navigation';
import { ExploreCategoryView } from '@/components/explore/explore-category-view';
import { fetchExploreData } from '@/lib/data/explore';
import { getCategoryPlayers, isExploreCategory } from '@/lib/explore-math';

export default async function ExploreCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!isExploreCategory(category)) {
    notFound();
  }

  const data = await fetchExploreData();
  const players = getCategoryPlayers(data.players, category, 50);

  return <ExploreCategoryView category={category} players={players} />;
}
