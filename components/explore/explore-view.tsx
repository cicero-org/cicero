'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Search as SearchIcon,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useDebouncedCallback } from 'use-debounce';
import { searchAction } from '@/app/(public)/(with-nav)/explore/actions';
import { ChangePill } from '@/components/dashboard/change-pill';
import {
  compositeOutput,
  deriveExploreBuckets,
  filterExplorePlayers,
  sortExplorePlayers,
  type ExplorePlayer,
  type ExploreSortKey,
  type PositionFilter,
  type PrRangeFilter,
  type SortDirection,
} from '@/lib/explore-math';
import type { ExploreData } from '@/lib/data/explore';
import type { SearchResult } from '@/lib/search';
import { cn } from '@/lib/utils';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const POSITIONS: { value: PositionFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'G', label: 'G' },
  { value: 'F', label: 'F' },
  { value: 'C', label: 'C' },
];

const PR_RANGES: { value: PrRangeFilter; label: string }[] = [
  { value: 'all', label: 'All PR' },
  { value: 'under-50', label: '< 50' },
  { value: '50-75', label: '50–75' },
  { value: '75-plus', label: '75+' },
];

const DEFAULT_TABLE_LIMIT = 23;

function getResultHref(item: SearchResult): Route {
  return (
    item.type === 'player' ? `/players/${item.id}` : `/users/${item.label}`
  ) as Route;
}

export function ExploreView({ data }: { data: ExploreData }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(
    null,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [, startSearch] = useTransition();
  const shouldReduceMotion = useReducedMotion();

  const [position, setPosition] = useState<PositionFilter>('ALL');
  const [team, setTeam] = useState('ALL');
  const [prRange, setPrRange] = useState<PrRangeFilter>('all');
  const [sortKey, setSortKey] = useState<ExploreSortKey>('pr');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const runSearch = useDebouncedCallback((raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      setActiveIndex(-1);
      return;
    }
    startSearch(async () => {
      const res = await searchAction({ query: trimmed, limit: 12 });
      setSearchResults(res.results);
      setActiveIndex(-1);
    });
  }, 220);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const buckets = useMemo(
    () => deriveExploreBuckets(data.players, 5),
    [data.players],
  );

  const filtered = useMemo(
    () =>
      filterExplorePlayers(data.players, {
        query: '',
        position,
        team,
        prRange,
      }),
    [data.players, position, team, prRange],
  );

  const sorted = useMemo(
    () => sortExplorePlayers(filtered, sortKey, sortDir),
    [filtered, sortKey, sortDir],
  );

  const hasActiveFilters =
    position !== 'ALL' || team !== 'ALL' || prRange !== 'all';

  const visibleRows = sorted.slice(0, DEFAULT_TABLE_LIMIT);

  function handleQueryChange(next: string) {
    setQuery(next);
    if (next.trim().length >= 2) {
      setSearchOpen(true);
      runSearch(next);
    } else {
      setSearchOpen(false);
      setSearchResults(null);
      setActiveIndex(-1);
    }
  }

  function clearSearch() {
    setQuery('');
    setSearchResults(null);
    setSearchOpen(false);
    setActiveIndex(-1);
  }

  function resetFilters() {
    setPosition('ALL');
    setTeam('ALL');
    setPrRange('all');
  }

  function handleSort(nextKey: ExploreSortKey) {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === 'name' ? 'asc' : 'desc');
    }
  }

  const showDropdown =
    searchOpen &&
    query.trim().length >= 2 &&
    searchResults !== null &&
    searchResults.length > 0;

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!showDropdown || !searchResults || searchResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (activeIndex + 1) % searchResults.length;
      setActiveIndex(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next =
        activeIndex <= 0 ? searchResults.length - 1 : activeIndex - 1;
      setActiveIndex(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      const target = searchResults[activeIndex];
      if (!target) return;
      e.preventDefault();
      setSearchOpen(false);
      setActiveIndex(-1);
      router.push(getResultHref(target));
    }
  }

  return (
    <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      {/* Region 1: Editorial search header (4 / 8 / 12) */}
      <section aria-label="Search prospects" className="page-grid">
        <div className="border-border col-span-4 flex flex-col gap-5 border-b pb-6 md:col-span-8 md:pb-8 lg:col-span-12">
          <div className="flex flex-col gap-1.5">
            <span className="text-eyebrow text-muted-foreground">Explore</span>
            <h1 className="font-display text-title text-foreground">
              Search for a Prospect
            </h1>
            <p className="text-body text-muted-foreground max-w-2xl">
              Look up any NBA player or user, track weekly movers, or filter the
              top 23 by PR Score to spot your next position.
            </p>
          </div>

          <div ref={searchBoxRef} className="relative w-full lg:max-w-xl">
              <SearchIcon
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <input
                type="text"
                enterKeyHint="search"
                role="combobox"
                aria-autocomplete="list"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onFocus={() => {
                  if (query.trim().length >= 2) setSearchOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search players or users..."
                aria-label="Search players or users"
                aria-expanded={showDropdown}
                aria-controls="explore-search-results"
                aria-activedescendant={
                  showDropdown && activeIndex >= 0
                    ? `explore-search-option-${activeIndex}`
                    : undefined
                }
                className="border-border-strong bg-card text-body text-foreground placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border pr-9 pl-9 outline-none focus-visible:ring-2"
              />
              {query ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-1"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}

              {/* Floating results panel — zero layout shift on the page below */}
              <AnimatePresence>
                {showDropdown ? (
                  <motion.div
                    id="explore-search-results"
                    role="listbox"
                    initial={{
                      opacity: 0,
                      y: shouldReduceMotion ? 0 : -4,
                      scale: shouldReduceMotion ? 1 : 0.98,
                    }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      y: shouldReduceMotion ? 0 : -4,
                      scale: shouldReduceMotion ? 1 : 0.98,
                    }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    style={{ transformOrigin: 'top center' }}
                    className="border-border bg-popover absolute top-full right-0 left-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-md border p-1"
                  >
                    <ul>
                      {searchResults.map((item, idx) => {
                        const href = getResultHref(item);
                        const isActive = idx === activeIndex;
                        const meta =
                          item.type === 'player'
                            ? [item.meta?.team, item.meta?.position]
                                .filter(Boolean)
                                .join(' · ')
                            : 'User';

                        return (
                          <motion.li
                            key={`${item.type}-${item.id}`}
                            id={`explore-search-option-${idx}`}
                            role="option"
                            aria-selected={isActive}
                            initial={{
                              opacity: 0,
                              y: shouldReduceMotion ? 0 : 4,
                            }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.15,
                              delay: shouldReduceMotion
                                ? 0
                                : Math.min(idx, 7) * 0.025,
                              ease: EASE_OUT,
                            }}
                          >
                            <Link
                              ref={(el) => {
                                optionRefs.current[idx] = el;
                              }}
                              href={href}
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => {
                                setSearchOpen(false);
                                setActiveIndex(-1);
                              }}
                              className={cn(
                                'text-body text-foreground flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 py-2 transition-[background-color] duration-100 ease',
                                isActive
                                  ? 'bg-secondary'
                                  : 'hover:bg-secondary',
                              )}
                            >
                              <span className="truncate font-medium">
                                {item.type === 'user'
                                  ? `@${item.label}`
                                  : item.label}
                              </span>
                              {meta ? (
                                <span className="text-muted-foreground shrink-0 text-xs">
                                  {meta}
                                </span>
                              ) : null}
                            </Link>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
        </div>
      </section>

      {/* Region 2: Discovery cards — 4+4+4 desktop, 4+4 then 8 tablet, 4+4+4 stacked mobile */}
      <section
        aria-label="Player discovery"
        className="page-grid gap-y-6 md:gap-y-8"
      >
        <DiscoveryCard
          className="col-span-4 md:col-span-4 lg:col-span-4"
          eyebrow="Trending up"
          title="Rising this week"
          players={buckets.trendingUp}
          seeAllHref="/explore/trending-up"
        />
        <DiscoveryCard
          className="col-span-4 md:col-span-4 lg:col-span-4"
          eyebrow="Falling"
          title="Cooling off"
          players={buckets.falling}
          seeAllHref="/explore/falling"
        />
        <DiscoveryCard
          className="col-span-4 md:col-span-8 lg:col-span-4"
          eyebrow="Underrated"
          title="High output, lower PR"
          players={buckets.underrated}
          metric="pra"
          seeAllHref="/explore/underrated"
        />
      </section>

      {/* Region 3: Top 23 sortable player table + filters (4 / 8 / 12) */}
      <section aria-label="Player table" className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <div className="flex flex-col gap-3 pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-baseline justify-between gap-4 lg:justify-start">
              <h2 className="font-display text-heading">
                {hasActiveFilters
                  ? 'Filtered players'
                  : `Top ${DEFAULT_TABLE_LIMIT} by PR`}
              </h2>
              <span className="num text-muted-foreground text-xs">
                {visibleRows.length}{' '}
                {visibleRows.length === 1 ? 'player' : 'players'}
              </span>
            </div>

            {/* Filter controls — centered wrap on mobile, left-aligned on tablet, right-aligned on desktop */}
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <div
                role="group"
                aria-label="Position filter"
                className="inline-flex shrink-0 items-center gap-1"
              >
                {POSITIONS.map((pos) => {
                  const active = position === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPosition(pos.value)}
                      className={cn(
                        'h-8 rounded-full border px-3 text-xs font-medium transition-[background-color,color,border-color] duration-100 ease md:rounded-sm',
                        active
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
                      )}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative inline-flex shrink-0 items-center">
                <select
                  aria-label="Team filter"
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  className="border-border bg-background text-foreground hover:border-border-strong focus-visible:ring-ring h-8 appearance-none rounded-full border pr-8 pl-3 text-xs font-medium outline-none focus-visible:ring-2 md:rounded-sm"
                >
                  <option value="ALL">All teams</option>
                  {data.teams.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute right-2.5 size-3.5"
                />
              </div>

              <div
                role="group"
                aria-label="PR range filter"
                className="inline-flex flex-wrap items-center justify-center gap-1 md:justify-start"
              >
                {PR_RANGES.map((r) => {
                  const active = prRange === r.value;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPrRange(r.value)}
                      className={cn(
                        'num h-8 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-[background-color,color,border-color] duration-100 ease md:rounded-sm',
                        active
                          ? 'border-foreground bg-foreground text-background'
                          : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
                      )}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-brand-text shrink-0 px-1.5 text-xs font-medium hover:underline"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          {visibleRows.length === 0 ? (
            <div className="flex flex-col items-start gap-3 py-8">
              <p className="text-body text-muted-foreground">
                No players match those filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="border-border-strong text-body text-foreground hover:bg-secondary h-9 rounded-md border px-3.5 font-medium transition-[background-color,color] duration-100 ease"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-border border-b">
                    <th className="eyebrow text-muted-foreground hidden w-12 py-2.5 pr-3 font-medium md:table-cell">
                      #
                    </th>
                    <th className="eyebrow text-muted-foreground py-2.5 pr-3 font-medium">
                      <SortHeader
                        label="Player"
                        active={sortKey === 'name'}
                        direction={sortDir}
                        onClick={() => handleSort('name')}
                      />
                    </th>
                    <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 font-medium md:table-cell">
                      Team
                    </th>
                    <th className="eyebrow text-muted-foreground px-3 py-2.5 text-right font-medium">
                      <SortHeader
                        label="PR"
                        active={sortKey === 'pr'}
                        direction={sortDir}
                        onClick={() => handleSort('pr')}
                        align="right"
                      />
                    </th>
                    <th className="eyebrow text-muted-foreground py-2.5 pl-3 text-right font-medium lg:px-3">
                      <SortHeader
                        label="~7D"
                        active={sortKey === 'change7d'}
                        direction={sortDir}
                        onClick={() => handleSort('change7d')}
                        align="right"
                      />
                    </th>
                    <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 text-right font-medium lg:table-cell">
                      Trend
                    </th>
                    <th className="eyebrow text-muted-foreground hidden py-2.5 pl-3 text-right font-medium lg:table-cell">
                      <SortHeader
                        label="Stats"
                        active={sortKey === 'ppg'}
                        direction={sortDir}
                        onClick={() => handleSort('ppg')}
                        align="right"
                      />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((player, index) => (
                    <tr
                      key={player.id}
                      className="border-border hover:bg-secondary/60 border-b transition-[background-color] duration-100 ease last:border-b-0"
                    >
                      <td className="num text-muted-foreground hidden py-3 pr-3 text-xs md:table-cell">
                        {index + 1}
                      </td>
                      <td className="py-3 pr-3">
                        <Link
                          href={`/players/${player.id}`}
                          className="flex flex-col"
                        >
                          <span className="text-body text-foreground font-medium">
                            <span className="md:hidden">
                              {player.shortName}
                            </span>
                            <span className="hidden md:inline">
                              {player.name}
                            </span>
                          </span>
                          <span className="text-muted-foreground text-xs md:hidden">
                            {player.team} · {player.position}
                          </span>
                        </Link>
                      </td>
                      <td className="text-body text-muted-foreground hidden px-3 py-3 md:table-cell">
                        {player.team}
                      </td>
                      <td className="num text-body text-foreground px-3 py-3 text-right">
                        {player.pr > 0 ? player.pr.toFixed(1) : '—'}
                      </td>
                      <td className="py-3 pl-3 text-right lg:px-3">
                        <ChangePill value={player.change7d} />
                      </td>
                      <td className="hidden px-3 py-3 text-right lg:table-cell">
                        <div className="inline-flex justify-end">
                          <Sparkline
                            values={player.sparkline}
                            trend={player.change7d}
                          />
                        </div>
                      </td>
                      <td className="num text-muted-foreground hidden py-3 pl-3 text-right text-xs lg:table-cell">
                        {player.ppg != null
                          ? `${player.ppg.toFixed(1)} / ${(player.rpg ?? 0).toFixed(1)} / ${(player.apg ?? 0).toFixed(1)}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DiscoveryCard({
  className,
  eyebrow,
  title,
  players,
  metric = 'change7d',
  seeAllHref,
}: {
  className?: string;
  eyebrow: string;
  title: string;
  players: ExplorePlayer[];
  metric?: 'change7d' | 'pra';
  seeAllHref: `/explore/${'trending-up' | 'falling' | 'underrated'}`;
}) {
  return (
    <div
      className={cn(
        'border-border bg-card flex flex-col justify-between rounded-md border p-5 lg:p-6',
        className,
      )}
    >
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="eyebrow text-muted-foreground">{eyebrow}</span>
          <Link
            href={seeAllHref as Route}
            className="text-brand-text text-xs font-medium hover:underline"
          >
            See all
          </Link>
        </div>
        <h2 className="font-display text-heading mt-1 mb-3">{title}</h2>

        {players.length === 0 ? (
          <p className="text-body text-muted-foreground py-2">
            {title === 'Rising this week'
              ? 'No players are up over the last week.'
              : title === 'Cooling off'
                ? 'No players are down over the last week.'
                : 'Scores will appear after the next refresh.'}
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {players.map((player, index) => (
              <li
                key={player.id}
                className={cn(index >= 3 && 'hidden md:block')}
              >
                <Link
                  href={`/players/${player.id}`}
                  className="hover:bg-secondary/60 -mx-2 flex items-center justify-between gap-3 rounded-sm px-2 py-2.5 transition-[background-color] duration-100 ease"
                >
                  <div className="min-w-0">
                    <p className="text-body text-foreground truncate font-medium">
                      {player.shortName}
                    </p>
                    <p className="num text-muted-foreground text-xs">
                      {player.team} · {player.pr.toFixed(1)} PR
                    </p>
                  </div>
                  {metric === 'pra' ? (
                    <span className="num bg-secondary text-foreground shrink-0 rounded-sm px-2 py-0.5 text-xs font-medium">
                      {compositeOutput(player).toFixed(1)} PRA
                    </span>
                  ) : (
                    <ChangePill value={player.change7d} />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function SortHeader({
  label,
  active,
  direction,
  onClick,
  align = 'left',
}: {
  label: string;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
  align?: 'left' | 'right';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'eyebrow inline-flex items-center gap-1 transition-[color] duration-100 ease',
        align === 'right' && 'ml-auto',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <span>{label}</span>
      {active ? (
        direction === 'desc' ? (
          <ArrowDown className="size-3" aria-hidden="true" />
        ) : (
          <ArrowUp className="size-3" aria-hidden="true" />
        )
      ) : null}
    </button>
  );
}

function Sparkline({
  values,
  trend,
}: {
  values: number[];
  trend: number;
}) {
  if (values.length < 2) {
    return <span className="num text-muted-foreground text-xs">—</span>;
  }

  const width = 64;
  const height = 20;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - 2 - ((v - min) / span) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const stroke =
    trend > 0.0001
      ? 'var(--up)'
      : trend < -0.0001
        ? 'var(--down)'
        : 'var(--chart-1)';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
