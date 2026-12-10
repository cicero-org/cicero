import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CANDIDATE_TABLES,
  FORBIDDEN_TABLES,
  addConstraintSql,
  assertCopyPlan,
  assertForeignKeyDefinition,
  assertSourceSql,
  ctidSelectSql,
  dropConstraintSql,
  evaluateRefreshGuards,
  filterOrphanRows,
  formatMissingParentIds,
  formatTableLoadLine,
  groupForeignKeyRows,
  hostOf,
  insertSql,
  isDevEndpointHost,
  keysetSelectSql,
  ORPHAN_PRODUCTION_NOTE,
  formatRefreshCount,
  refreshCountError,
  orphanKeysFor,
  parseArgs,
  partitionCopyTables,
  planColumns,
  quoteIdent,
  redact,
  referencedColumnsOf,
  rememberLoadedParentKeys,
  runCli,
  sameDatabaseHost,
  truncateSql,
  type ForeignKey,
  type ForeignKeyColumn,
} from './refresh-dev-db';

const DEV_HOST = 'ep-polished-violet-a5z53va9.us-east-2.aws.neon.tech';
const DEV_POOLER = 'ep-polished-violet-a5z53va9-pooler.us-east-2.aws.neon.tech';
const PROD_HOST = 'ep-ancient-rain-123456.us-east-2.aws.neon.tech';
const PASSWORD = 'super-secret-password';

function url(host: string, database = 'neondb'): string {
  return `postgresql://noel:${PASSWORD}@${host}/${database}?sslmode=require`;
}

const schemaKeys: ForeignKey[] = [
  {
    table: 'players',
    references: 'teams',
    constraint: 'players_TEAM_ID_teams_TEAM_ID_fk',
  },
  {
    table: 'player_stats',
    references: 'players',
    constraint: 'player_stats_player_id_players_id_fk',
  },
  {
    table: 'player_averages',
    references: 'players',
    constraint: 'player_averages_player_id_players_id_fk',
  },
  {
    table: 'cicero_scores',
    references: 'players',
    constraint: 'cicero_scores_id_players_id_fk',
  },
];

describe('refresh dev database guards', () => {
  it('accepts the Neon dev endpoint, pooled or direct', () => {
    expect(isDevEndpointHost(DEV_HOST)).toBe(true);
    expect(isDevEndpointHost(DEV_POOLER)).toBe(true);
    expect(
      isDevEndpointHost(
        'ep-polished-violet-a5z53va9-pooler.c-3.us-east-1.aws.neon.tech',
      ),
    ).toBe(true);
    expect(isDevEndpointHost('ep-polished-violet-a5z53va9.attacker.com')).toBe(
      false,
    );
    expect(
      isDevEndpointHost('ep-polished-violet-a5z53va9-extra.neon.tech'),
    ).toBe(false);
    expect(isDevEndpointHost(PROD_HOST)).toBe(false);
  });

  it('treats pooled and direct Neon endpoints as the same database host', () => {
    expect(sameDatabaseHost(DEV_HOST, DEV_POOLER)).toBe(true);
    expect(sameDatabaseHost(DEV_HOST, PROD_HOST)).toBe(false);
    expect(sameDatabaseHost('localhost', 'localhost')).toBe(true);
    expect(sameDatabaseHost('localhost', 'localhost-pooler')).toBe(false);
  });

  it('refuses equal URLs and does not echo them', () => {
    const decision = evaluateRefreshGuards({
      sourceUrl: `  ${url(DEV_HOST)}  `,
      targetUrl: url(DEV_HOST),
      explicitTargetHost: undefined,
      yes: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) {
      expect(decision.reason).toMatch(/same/i);
      expect(decision.reason).not.toContain(PASSWORD);
      expect(decision.reason).not.toContain('postgresql://');
    }
  });

  it('refuses a pooled and direct pair of the same dev endpoint', () => {
    const decision = evaluateRefreshGuards({
      sourceUrl: url(DEV_HOST),
      targetUrl: url(DEV_POOLER),
      explicitTargetHost: DEV_POOLER,
      yes: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) {
      expect(decision.reason).toMatch(/same database host/i);
      expect(decision.targetHost).toBe(DEV_POOLER);
    }
  });

  it('refuses a target that is not the dev endpoint', () => {
    const decision = evaluateRefreshGuards({
      sourceUrl: url(PROD_HOST),
      targetUrl: url('localhost'),
      explicitTargetHost: undefined,
      yes: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) {
      expect(decision.reason).toContain('ep-polished-violet-a5z53va9');
      expect(decision.reason).not.toContain(PASSWORD);
    }
  });

  it('allows the dev host only after --yes', () => {
    const input = {
      sourceUrl: url(PROD_HOST),
      targetUrl: url(DEV_POOLER),
      explicitTargetHost: undefined,
    };
    const blocked = evaluateRefreshGuards({ ...input, yes: false });
    const allowed = evaluateRefreshGuards({ ...input, yes: true });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.reason).toMatch(/--yes/);
    expect(blocked.targetHost).toBe(DEV_POOLER);
    expect(allowed).toEqual({ ok: true, targetHost: DEV_POOLER });
  });

  it('allows the direct dev host', () => {
    expect(
      evaluateRefreshGuards({
        sourceUrl: url(PROD_HOST, 'postgres'),
        targetUrl: url(DEV_HOST),
        explicitTargetHost: undefined,
        yes: true,
      }),
    ).toEqual({ ok: true, targetHost: DEV_HOST });
  });

  it('requires --target-host to match the URL host', () => {
    const matched = evaluateRefreshGuards({
      sourceUrl: url(PROD_HOST),
      targetUrl: url('db.internal.example'),
      explicitTargetHost: 'db.internal.example',
      yes: true,
    });
    const mismatched = evaluateRefreshGuards({
      sourceUrl: url(PROD_HOST),
      targetUrl: url(DEV_HOST),
      explicitTargetHost: 'other.example',
      yes: true,
    });
    expect(matched.ok).toBe(true);
    expect(mismatched.ok).toBe(false);
  });

  it('still refuses the source host when --target-host matches it', () => {
    const decision = evaluateRefreshGuards({
      sourceUrl: url(PROD_HOST),
      targetUrl: url(PROD_HOST, 'other'),
      explicitTargetHost: PROD_HOST,
      yes: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.reason).toMatch(/same database host/i);
  });

  it('rejects missing and non-postgres URLs without echoing them', () => {
    expect(
      evaluateRefreshGuards({
        sourceUrl: undefined,
        targetUrl: url(DEV_HOST),
        explicitTargetHost: undefined,
        yes: true,
      }).ok,
    ).toBe(false);
    const bad = evaluateRefreshGuards({
      sourceUrl: `not a url ${PASSWORD}`,
      targetUrl: url(DEV_HOST),
      explicitTargetHost: undefined,
      yes: true,
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).not.toContain(PASSWORD);
    expect(hostOf('https://example.com/db')).toBeNull();
  });
});

describe('refresh dev database command', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('does not connect when the guards refuse', async () => {
    const connect = vi.fn();
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((message: unknown) => {
      errors.push(String(message));
    });
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const code = await runCli(
      [],
      {
        SOURCE_DATABASE_URL: url(PROD_HOST),
        DEV_DATABASE_URL: url(DEV_HOST),
      },
      connect,
    );

    expect(code).toBe(1);
    expect(connect).not.toHaveBeenCalled();
    expect(errors.join('\n')).toMatch(/--yes/);
    expect(errors.join('\n')).not.toContain(PASSWORD);
  });

  it('connects only after the guards pass', async () => {
    const connect = vi.fn(async () => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const source = url(PROD_HOST);
    const target = url(DEV_POOLER);

    const code = await runCli(
      ['--yes'],
      { SOURCE_DATABASE_URL: source, DEV_DATABASE_URL: target },
      connect,
    );

    expect(code).toBe(0);
    expect(connect).toHaveBeenCalledWith(source, target);
  });

  it('rejects a URL passed as --target-host', async () => {
    const connect = vi.fn();
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((message: unknown) => {
      errors.push(String(message));
    });

    const code = await runCli(
      [`--target-host=postgresql://user:${PASSWORD}@evil.example/db`, '--yes'],
      {
        SOURCE_DATABASE_URL: url(PROD_HOST),
        DEV_DATABASE_URL: url(DEV_HOST),
      },
      connect,
    );

    expect(code).toBe(1);
    expect(connect).not.toHaveBeenCalled();
    expect(errors.join('\n')).not.toContain(PASSWORD);
    expect(errors.join('\n')).not.toContain('postgresql://');
  });

  it('parses --target-host as a flag or assignment', () => {
    expect(parseArgs(['--yes', '--target-host', DEV_HOST])).toEqual({
      yes: true,
      explicitTargetHost: DEV_HOST,
    });
    expect(parseArgs([`--target-host=${DEV_POOLER}`])).toEqual({
      yes: false,
      explicitTargetHost: DEV_POOLER,
    });
  });
});

describe('reference table selection', () => {
  it('copies the public NBA tables and none of the user tables', () => {
    expect([...FORBIDDEN_TABLES]).toEqual([
      'users',
      'accounts',
      'sessions',
      'verifications',
      'follows',
      'transactions',
    ]);
    expect([...CANDIDATE_TABLES]).toEqual([
      'teams',
      'players',
      'player_stats',
      'player_averages',
      'cicero_scores',
    ]);

    const partition = partitionCopyTables(
      CANDIDATE_TABLES,
      schemaKeys,
      FORBIDDEN_TABLES,
    );
    expect(partition).toEqual({
      included: [...CANDIDATE_TABLES],
      excluded: [],
      blocked: [],
    });
    expect(() => assertCopyPlan(partition)).not.toThrow();
  });

  it('drops a candidate that references a user table and blocks its children', () => {
    const partition = partitionCopyTables(
      CANDIDATE_TABLES,
      [
        ...schemaKeys,
        {
          table: 'players',
          references: 'users',
          constraint: 'players_user_id_users_id_fk',
        },
      ],
      FORBIDDEN_TABLES,
    );
    expect(partition.excluded.map((entry) => entry.table)).toEqual(['players']);
    expect(partition.excluded[0]?.reason).toMatch(/references users/);
    expect(partition.blocked.map((entry) => entry.table)).toEqual([
      'player_stats',
      'player_averages',
      'cicero_scores',
    ]);
    expect(partition.included).toEqual(['teams']);
    expect(() => assertCopyPlan(partition)).toThrow(/foreign keys/i);
  });

  it('keeps an incoming foreign key from transactions from excluding players', () => {
    const partition = partitionCopyTables(
      CANDIDATE_TABLES,
      schemaKeys,
      FORBIDDEN_TABLES,
    );
    expect(partition.included).toContain('players');
    expect(partition.included).toContain('player_stats');
  });
});

describe('copy SQL', () => {
  const columns = [
    { name: 'id', formatType: 'integer', identityAlways: false },
    { name: 'TEAM_ID', formatType: 'integer', identityAlways: false },
  ];

  it('truncates only the selected tables and does not cascade', () => {
    const sql = truncateSql(['cicero_scores', 'players', 'teams']);
    expect(sql).toBe(
      'TRUNCATE TABLE "public"."cicero_scores", "public"."players", "public"."teams" RESTART IDENTITY',
    );
    expect(sql).not.toMatch(/cascade/i);
    for (const table of FORBIDDEN_TABLES) {
      expect(sql).not.toContain(table);
    }
  });

  it('builds inserts in parameter order and overrides identity columns', () => {
    expect(
      insertSql(
        'public',
        'players',
        [{ name: 'id', formatType: 'integer', identityAlways: true }],
        1,
      ).text,
    ).toBe(
      'INSERT INTO "public"."players" ("id") OVERRIDING SYSTEM VALUE VALUES ($1::integer)',
    );
    const batch = insertSql('public', 'teams', columns, 2);
    expect(batch.parameterCount).toBe(4);
    expect(batch.text).toContain('($1::integer, $2::integer)');
    expect(batch.text).toContain('($3::integer, $4::integer)');
    expect(batch.text).not.toContain('OVERRIDING');
  });

  it('pages by primary key or ctid', () => {
    const keyset = keysetSelectSql(
      'public',
      'players',
      columns,
      [columns[0]!],
      400,
    );
    expect(keyset).toContain(
      'WHERE ($1::text IS NULL) OR "src"."id" > $1::integer',
    );
    expect(keyset).toContain('ORDER BY "src"."id"');
    expect(keyset).toContain('"src"."id"::text');
    expect(keyset).not.toMatch(/ORDER BY "id"/);
    const composite = keysetSelectSql('public', 'players', columns, columns, 10);
    expect(composite).toContain(
      '("src"."id", "src"."TEAM_ID") > ($1::integer, $2::integer)',
    );
    expect(composite).toContain('ORDER BY "src"."id", "src"."TEAM_ID"');
    const ctid = ctidSelectSql('public', 'cicero_scores', columns, 400);
    expect(ctid).toContain('"src"."ctid" > $1::tid');
    expect(ctid).toContain('ORDER BY "src"."ctid"');
    expect(ctid).not.toMatch(/ORDER BY ctid\b/);
    expect(() =>
      keysetSelectSql(
        'public',
        'players',
        columns,
        [
          {
            name: 'id',
            formatType: 'integer; drop table users',
            identityAlways: false,
          },
        ],
        10,
      ),
    ).toThrow(/unsafe Postgres type/i);
  });

  it('accepts matching row counts and fails a short copy', () => {
    expect(
      refreshCountError([
        { table: 'players', source: 8, target: 8, skipped: 0 },
        { table: 'player_stats', source: 10, target: 8, skipped: 2 },
      ]),
    ).toBeNull();
    expect(
      formatRefreshCount({
        table: 'players',
        source: 8,
        target: 4,
        skipped: 0,
      }),
    ).toBe('players: source 8, target 4, skipped 0');
    const message = refreshCountError([
      { table: 'teams', source: 31, target: 31, skipped: 0 },
      { table: 'players', source: 8, target: 4, skipped: 0 },
      { table: 'cicero_scores', source: 12, target: 12, skipped: 1 },
    ]);
    expect(message).toMatch(/players: source 8, target 4, skipped 0/);
    expect(message).toMatch(/cicero_scores: source 12, target 12, skipped 1/);
    expect(message).not.toMatch(/teams/);
  });

  it('refuses writes against the source database', () => {
    expect(() => assertSourceSql('BEGIN READ ONLY')).not.toThrow();
    expect(() => assertSourceSql('SELECT 1')).not.toThrow();
    expect(() => assertSourceSql('BEGIN')).toThrow(/non-SELECT/i);
    expect(() => assertSourceSql('INSERT INTO players VALUES (1)')).toThrow(
      /non-SELECT/i,
    );
    expect(() => assertSourceSql('SELECT 1; SELECT 2')).toThrow(/multiple/i);
  });

  it('restores external foreign keys without accepting other SQL', () => {
    const definition =
      'FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE NO ACTION';
    expect(assertForeignKeyDefinition(definition)).toBeUndefined();
    expect(
      dropConstraintSql(
        'public',
        'transactions',
        'transactions_player_id_players_id_fk',
      ),
    ).toBe(
      'ALTER TABLE "public"."transactions" DROP CONSTRAINT "transactions_player_id_players_id_fk"',
    );
    expect(
      addConstraintSql(
        'public',
        'transactions',
        'transactions_player_id_players_id_fk',
        definition,
      ),
    ).toContain(definition);
    expect(() =>
      addConstraintSql('public', 'transactions', 'bad', 'DROP TABLE users'),
    ).toThrow(/not a foreign key/i);
  });

  it('plans shared columns and rejects unsafe drift', () => {
    expect(
      planColumns(
        'teams',
        [
          {
            name: 'TEAM_ID',
            notNull: true,
            hasDefault: false,
            generated: false,
            identityAlways: false,
            formatType: 'integer',
          },
          {
            name: 'name',
            notNull: true,
            hasDefault: false,
            generated: true,
            identityAlways: false,
            formatType: 'text',
          },
        ],
        [
          {
            name: 'TEAM_ID',
            notNull: true,
            hasDefault: false,
            generated: false,
            identityAlways: false,
            formatType: 'integer',
          },
        ],
      ).map((column) => column.name),
    ).toEqual(['TEAM_ID']);

    expect(() =>
      planColumns(
        'teams',
        [
          {
            name: 'TEAM_ID',
            notNull: true,
            hasDefault: false,
            generated: false,
            identityAlways: false,
            formatType: 'integer',
          },
        ],
        [
          {
            name: 'TEAM_ID',
            notNull: true,
            hasDefault: false,
            generated: false,
            identityAlways: false,
            formatType: 'integer',
          },
          {
            name: 'required_extra',
            notNull: true,
            hasDefault: false,
            generated: false,
            identityAlways: false,
            formatType: 'text',
          },
        ],
      ),
    ).toThrow(/required_extra/);
  });

  it('redacts connection URLs and refuses unsafe identifiers', () => {
    expect(
      redact(`connect failed ${url(PROD_HOST)}`, [url(PROD_HOST)]),
    ).not.toContain(PASSWORD);
    expect(
      redact(`connect failed ${url(PROD_HOST)}`, [url(PROD_HOST)]),
    ).not.toContain('postgresql://');
    expect(() => quoteIdent('teams"; drop table users')).toThrow(/identifier/i);
  });
});

const referenceColumns = {
  playersTeam: {
    column: 'TEAM_ID',
    referencesColumn: 'TEAM_ID',
    nullable: false,
  },
  statsPlayer: {
    column: 'player_id',
    referencesColumn: 'id',
    nullable: false,
  },
  averagesPlayer: {
    column: 'player_id',
    referencesColumn: 'id',
    nullable: true,
  },
  scoresPlayer: {
    column: 'id',
    referencesColumn: 'id',
    nullable: false,
  },
} satisfies Record<string, ForeignKeyColumn>;

function parentKeys(
  entries: readonly (readonly [
    string,
    readonly (readonly [string, readonly string[]])[],
  ])[],
): Map<string, Map<string, Set<string>>> {
  return new Map(
    entries.map(([table, columns]) => [
      table,
      new Map(columns.map(([column, ids]) => [column, new Set(ids)])),
    ]),
  );
}

describe('orphan foreign key filtering', () => {
  const copied = new Set([
    'teams',
    'players',
    'player_stats',
    'player_averages',
    'cicero_scores',
  ]);

  it('builds column-level foreign keys from catalog rows', () => {
    const grouped = groupForeignKeyRows([
      {
        table: 'players',
        references: 'teams',
        constraint: 'players_TEAM_ID_teams_TEAM_ID_fk',
        ...referenceColumns.playersTeam,
      },
      {
        table: 'roster',
        references: 'parent',
        constraint: 'roster_pair_fk',
        column: 'player_id',
        referencesColumn: 'id',
        nullable: true,
      },
      {
        table: 'roster',
        references: 'parent',
        constraint: 'roster_pair_fk',
        column: 'team_id',
        referencesColumn: 'team_id',
        nullable: true,
      },
    ]);

    expect(grouped).toEqual([
      {
        table: 'players',
        references: 'teams',
        constraint: 'players_TEAM_ID_teams_TEAM_ID_fk',
        columns: [referenceColumns.playersTeam],
      },
      {
        table: 'roster',
        references: 'parent',
        constraint: 'roster_pair_fk',
        columns: [
          {
            column: 'player_id',
            referencesColumn: 'id',
            nullable: true,
          },
          {
            column: 'team_id',
            referencesColumn: 'team_id',
            nullable: true,
          },
        ],
      },
    ]);
  });

  it('filters only foreign keys whose parent table is being copied', () => {
    const keys: ForeignKey[] = [
      ...schemaKeys.map((key) => ({
        ...key,
        columns: [
          key.table === 'players'
            ? referenceColumns.playersTeam
            : key.table === 'cicero_scores'
              ? referenceColumns.scoresPlayer
              : referenceColumns.statsPlayer,
        ],
      })),
      {
        table: 'player_stats',
        references: 'games',
        constraint: 'player_stats_game_id_games_id_fk',
        columns: [
          { column: 'game_id', referencesColumn: 'id', nullable: false },
        ],
      },
    ];

    expect(
      orphanKeysFor('player_stats', keys, copied).map((key) => key.references),
    ).toEqual(['players']);
    expect(
      orphanKeysFor('players', keys, copied).map((key) => key.references),
    ).toEqual(['teams']);
    expect(referencedColumnsOf('teams', keys, copied)).toEqual(['TEAM_ID']);
    expect(referencedColumnsOf('players', keys, copied)).toEqual(['id']);
    expect(() =>
      orphanKeysFor(
        'player_stats',
        [
          {
            table: 'player_stats',
            references: 'players',
            constraint: 'player_stats_player_id_players_id_fk',
          },
        ],
        copied,
      ),
    ).toThrow(/column metadata/);
  });

  it('drops rows whose parent was not loaded and keeps nullable NULLs', () => {
    const loaded = parentKeys([
      ['teams', [['TEAM_ID', ['1', '2']]]],
      ['players', [['id', ['10']]]],
    ]);

    const players = filterOrphanRows(
      [
        ['10', '1', 'kept'],
        ['11', '99', 'orphan-name'],
        ['12', null, 'null-team'],
      ],
      [{ name: 'id' }, { name: 'TEAM_ID' }, { name: 'name' }],
      [
        {
          references: 'teams',
          columns: [{ ...referenceColumns.playersTeam, nullable: true }],
        },
      ],
      loaded,
    );
    expect(players.kept).toEqual([
      ['10', '1', 'kept'],
      ['12', null, 'null-team'],
    ]);
    expect(players.skipped).toBe(1);
    expect(players.missing).toEqual([{ parent: 'teams', ids: ['99'] }]);
    expect(JSON.stringify(players.missing)).not.toContain('orphan-name');

    const stats = filterOrphanRows(
      [
        ['s1', '10', 'line'],
        ['s2', '11', 'other-line'],
        ['s3', null, 'null-player'],
        ['s4', 10, 'numeric-id'],
      ],
      [{ name: 'stats_id' }, { name: 'player_id' }, { name: 'comment' }],
      [
        {
          references: 'players',
          columns: [{ ...referenceColumns.statsPlayer, nullable: true }],
        },
      ],
      loaded,
    );
    expect(stats.kept).toEqual([
      ['s1', '10', 'line'],
      ['s3', null, 'null-player'],
      ['s4', 10, 'numeric-id'],
    ]);
    expect(stats.skipped).toBe(1);
    expect(stats.missing).toEqual([{ parent: 'players', ids: ['11'] }]);
    expect(JSON.stringify(stats.missing)).not.toContain('other-line');
  });

  it('does not treat a NULL in a non-nullable foreign key as an orphan', () => {
    const result = filterOrphanRows(
      [['10', null]],
      [{ name: 'id' }, { name: 'TEAM_ID' }],
      [{ references: 'teams', columns: [referenceColumns.playersTeam] }],
      parentKeys([['teams', [['TEAM_ID', ['1']]]]]),
    );
    expect(result.kept).toEqual([['10', null]]);
    expect(result.skipped).toBe(0);
  });

  it('does not keep a child of a parent row that was itself skipped', () => {
    const loaded = new Map<string, Map<string, Set<string>>>();
    rememberLoadedParentKeys(
      loaded,
      'teams',
      [{ name: 'TEAM_ID' }],
      [['1'], ['2']],
      ['TEAM_ID'],
    );
    const players = filterOrphanRows(
      [
        ['10', '1'],
        ['11', '99'],
        ['12', null],
      ],
      [{ name: 'id' }, { name: 'TEAM_ID' }],
      [
        {
          references: 'teams',
          columns: [{ ...referenceColumns.playersTeam, nullable: true }],
        },
      ],
      loaded,
    );
    rememberLoadedParentKeys(
      loaded,
      'players',
      [{ name: 'id' }, { name: 'TEAM_ID' }],
      players.kept,
      ['id'],
    );

    expect([...(loaded.get('players')?.get('id') ?? [])].sort()).toEqual([
      '10',
      '12',
    ]);

    const averages = filterOrphanRows(
      [
        ['a1', '10'],
        ['a2', '11'],
        ['a3', null],
      ],
      [{ name: 'id' }, { name: 'player_id' }],
      [{ references: 'players', columns: [referenceColumns.averagesPlayer] }],
      loaded,
    );
    const scores = filterOrphanRows(
      [
        ['10', '88'],
        ['11', '70'],
        [null, '5'],
      ],
      [{ name: 'id' }, { name: 'cicero_score' }],
      [{ references: 'players', columns: [referenceColumns.scoresPlayer] }],
      loaded,
    );

    expect(averages.kept.map((row) => row[0])).toEqual(['a1', 'a3']);
    expect(averages.missing).toEqual([{ parent: 'players', ids: ['11'] }]);
    expect(scores.kept.map((row) => row[0])).toEqual(['10', null]);
    expect(scores.missing).toEqual([{ parent: 'players', ids: ['11'] }]);
    expect(scores.skipped).toBe(1);
  });

  it('keeps a composite foreign key when any column is NULL', () => {
    const result = filterOrphanRows(
      [
        [null, '99'],
        ['5', '99'],
        ['5', '1'],
        [null, null],
        ['8', '1'],
      ],
      [{ name: 'player_id' }, { name: 'team_id' }],
      [
        {
          references: 'parents',
          columns: [
            { column: 'player_id', referencesColumn: 'id', nullable: true },
            { column: 'team_id', referencesColumn: 'team_id', nullable: true },
          ],
        },
      ],
      parentKeys([
        [
          'parents',
          [
            ['id', ['5']],
            ['team_id', ['1']],
          ],
        ],
      ]),
    );

    expect(result.kept).toEqual([
      [null, '99'],
      ['5', '1'],
      [null, null],
    ]);
    expect(result.skipped).toBe(2);
    expect(result.missing).toEqual([{ parent: 'parents', ids: ['99', '8'] }]);
  });

  it('still skips a row when a second foreign key is missing', () => {
    const result = filterOrphanRows(
      [
        ['10', null, '99', 'secret'],
        ['11', '8', '77', 'also-secret'],
      ],
      [
        { name: 'id' },
        { name: 'player_id' },
        { name: 'TEAM_ID' },
        { name: 'note' },
      ],
      [
        {
          references: 'players',
          columns: [{ ...referenceColumns.statsPlayer, nullable: true }],
        },
        { references: 'teams', columns: [referenceColumns.playersTeam] },
      ],
      parentKeys([
        ['players', [['id', ['10']]]],
        ['teams', [['TEAM_ID', ['1']]]],
      ]),
    );

    expect(result.kept).toEqual([]);
    expect(result.skipped).toBe(2);
    expect(result.missing).toEqual([
      { parent: 'teams', ids: ['99', '77'] },
      { parent: 'players', ids: ['8'] },
    ]);
    expect(JSON.stringify(result.missing)).not.toContain('secret');
    expect(
      formatTableLoadLine('player_stats', 4, result.skipped, result.missing),
    ).toBe(
      'player_stats: loaded 4, skipped 2 orphan rows (missing teams, players)',
    );
  });

  it('reports only a few example parent ids', () => {
    const rows = Array.from({ length: 7 }, (_, index) => [
      String(index),
      String(100 + index),
      `name-${index}`,
    ]);
    const result = filterOrphanRows(
      rows,
      [{ name: 'stats_id' }, { name: 'player_id' }, { name: 'name' }],
      [{ references: 'players', columns: [referenceColumns.statsPlayer] }],
      parentKeys([['players', [['id', []]]]]),
    );

    expect(result.skipped).toBe(7);
    expect(result.kept).toEqual([]);
    expect(result.missing).toEqual([
      { parent: 'players', ids: ['100', '101', '102', '103', '104'] },
    ]);
    expect(formatTableLoadLine('player_stats', 0, 7, result.missing)).toBe(
      'player_stats: loaded 0, skipped 7 orphan rows (missing players)',
    );
    expect(
      formatMissingParentIds('players', result.missing[0]?.ids ?? []),
    ).toBe('Example missing players ids: 100, 101, 102, 103, 104');
    expect(formatTableLoadLine('teams', 31, 0, [])).toBe(
      'teams: loaded 31, skipped 0 orphan rows',
    );
    expect(ORPHAN_PRODUCTION_NOTE).toMatch(/cicero-scripts/);
    expect(ORPHAN_PRODUCTION_NOTE).not.toMatch(/\d/);
  });

  it('refuses to filter before the parent table has been loaded', () => {
    expect(() =>
      filterOrphanRows(
        [['1']],
        [{ name: 'player_id' }],
        [{ references: 'players', columns: [referenceColumns.statsPlayer] }],
        new Map(),
      ),
    ).toThrow(/before that table is loaded/);

    let message = '';
    try {
      filterOrphanRows(
        [[{ name: 'secret' }]],
        [{ name: 'player_id' }],
        [{ references: 'players', columns: [referenceColumns.statsPlayer] }],
        parentKeys([['players', [['id', ['1']]]]]),
      );
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toMatch(/unsupported type/);
    expect(message).not.toContain('secret');
  });
});
