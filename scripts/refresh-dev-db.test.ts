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
  hostOf,
  insertSql,
  isDevEndpointHost,
  keysetSelectSql,
  parseArgs,
  partitionCopyTables,
  planColumns,
  quoteIdent,
  redact,
  runCli,
  sameDatabaseHost,
  truncateSql,
  type ForeignKey,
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
    expect(
      keysetSelectSql('public', 'players', columns, [columns[0]!], 400),
    ).toContain('WHERE ($1::text IS NULL) OR "id" > $1::integer');
    expect(ctidSelectSql('public', 'cicero_scores', columns, 400)).toContain(
      'ctid > $1::tid',
    );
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
