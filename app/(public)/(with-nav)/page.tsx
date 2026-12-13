import { LandingView } from '@/components/landing/landing-view';
import { fetchExploreData } from '@/lib/data/explore';
import { fetchPlayerDataByID } from '@/lib/data/players';
import {
  LANDING_FEATURED_POOL,
  pickDailyFeatured,
} from '@/lib/landing-sample';
import { prChange7d } from '@/lib/player-page-math';

export default async function Home() {
  const { players } = await fetchExploreData();
  // Rank by points, not Pulse Rating — the score is not the popularity signal.
  const pool = [...players]
    .filter((p) => (p.ppg ?? 0) > 0)
    .sort((a, b) => (b.ppg ?? 0) - (a.ppg ?? 0))
    .slice(0, LANDING_FEATURED_POOL);
  const featured = pickDailyFeatured(pool);
  const detail = featured ? await fetchPlayerDataByID(featured.id) : null;
  const series = detail?.pr_price_series ?? [];
  const change = prChange7d(series) ?? featured?.change7d ?? 0;

  return (
    <LandingView
      sample={
        featured
          ? {
              id: featured.id,
              name: featured.name,
              team: featured.team,
              pr: featured.pr,
              change,
              series: series.map((point) => ({
                label: point.label,
                score: point.score,
              })),
            }
          : null
      }
    />
  );
}
