import { LandingView } from '@/components/landing/landing-view';
import { fetchExploreData } from '@/lib/data/explore';

export default async function Home() {
  const { players } = await fetchExploreData();
  const featured =
    players.find((p) => p.pr > 0 && p.sparkline.length >= 2) ??
    players.find((p) => p.pr > 0) ??
    null;

  return (
    <LandingView
      sample={
        featured
          ? {
              id: featured.id,
              name: featured.name,
              team: featured.team,
              pr: featured.pr,
              change: featured.change7d,
              sparkline: featured.sparkline,
            }
          : null
      }
    />
  );
}
