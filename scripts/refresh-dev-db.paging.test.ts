import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { readSourcePages, type PlannedColumn } from './refresh-dev-db';

const boundaryIds = [
  2544, 101108, 200768, 201142, 204456, 1628369, 1641748, 1642355,
];

type Query = (sql: string, params?: readonly unknown[]) => string[][];

function findPostgresBin(name: string): string {
  const root = '/usr/lib/postgresql';
  const versions = readdirSync(root).sort().reverse();
  for (const version of versions) {
    const candidate = join(root, version, 'bin', name);
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `PostgreSQL binary ${name} was not found. Install PostgreSQL to run this test.`,
  );
}

function run(bin: string, args: string[]): string {
  try {
    return execFileSync(bin, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    const failed = error as { stderr?: string; stdout?: string };
    const detail = `${failed.stderr ?? ''}\n${failed.stdout ?? ''}`
      .trim()
      .slice(0, 2000);
    throw new Error(`${bin} failed: ${detail || 'no output'}`);
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Could not reserve a local port'));
        return;
      }
      const { port } = address;
      server.close((closeError) => {
        if (closeError) reject(closeError);
        else resolve(port);
      });
    });
  });
}

function bindParams(sql: string, params: readonly unknown[]): string {
  let text = sql;
  for (let index = params.length; index >= 1; index -= 1) {
    const value = params[index - 1];
    const literal =
      value === null || value === undefined
        ? 'NULL'
        : `'${String(value).replaceAll("'", "''")}'`;
    const token = `$${index}`;
    if (!text.includes(token)) {
      throw new Error(`SQL is missing ${token}`);
    }
    text = text.replaceAll(token, literal);
  }
  if (/\$\d+/.test(text)) {
    throw new Error('SQL still has unbound parameters');
  }
  return text;
}

function parseTable(output: string): string[][] {
  const trimmed = output.replace(/\n$/, '');
  if (trimmed.length === 0) return [];
  return trimmed.split('\n').map((line) => line.split('\t'));
}

async function startCluster(): Promise<{ query: Query; stop: () => void }> {
  const initdb = findPostgresBin('initdb');
  const pgCtl = findPostgresBin('pg_ctl');
  const psql = findPostgresBin('psql');
  const dataDir = mkdtempSync(join(tmpdir(), 'refresh-paging-'));
  const logPath = join(dataDir, 'server.log');
  const port = await freePort();
  run(initdb, [
    '-D',
    dataDir,
    '-U',
    'refresh',
    '--auth=trust',
    '--locale=C',
    '--encoding=UTF8',
    '--no-sync',
  ]);
  try {
    run(pgCtl, [
      '-D',
      dataDir,
      '-l',
      logPath,
      '-w',
      '-o',
      `-h 127.0.0.1 -p ${port} -k ${dataDir} -c listen_addresses=127.0.0.1 -c fsync=off`,
      'start',
    ]);
  } catch (error) {
    const log = existsSync(logPath)
      ? readFileSync(logPath, 'utf8').slice(-2000)
      : '';
    rmSync(dataDir, { recursive: true, force: true });
    throw new Error(
      `${error instanceof Error ? error.message : String(error)}\n${log}`,
    );
  }

  const psqlArgs = [
    '-X',
    '-q',
    '-v',
    'ON_ERROR_STOP=1',
    '-h',
    '127.0.0.1',
    '-p',
    String(port),
    '-U',
    'refresh',
    '-d',
    'postgres',
  ];

  function query(sql: string, params: readonly unknown[] = []): string[][] {
    const output = run(psql, [
      ...psqlArgs,
      '-At',
      '-F',
      '\t',
      '-c',
      bindParams(sql, params),
    ]);
    return parseTable(output);
  }

  return {
    query,
    stop() {
      try {
        run(pgCtl, ['-D', dataDir, '-w', '-m', 'immediate', 'stop']);
      } finally {
        rmSync(dataDir, { recursive: true, force: true });
      }
    },
  };
}

function collectUnqualifiedKeyset(query: Query, limit: number): string[] {
  const sql = `SELECT "id"::text FROM players WHERE ($1::text IS NULL) OR "id" > $1::integer ORDER BY "id" LIMIT ${limit}`;
  const ids: string[] = [];
  let cursor: string | null = null;
  for (;;) {
    const rows = query(sql, [cursor]);
    if (rows.length === 0) break;
    ids.push(...rows.map((row) => row[0] ?? ''));
    if (rows.length < limit) break;
    const next = rows[rows.length - 1]?.[0];
    if (!next || next === cursor) {
      throw new Error('Unqualified id paging did not advance');
    }
    cursor = next;
  }
  return ids;
}

function collectUnqualifiedCtid(query: Query, limit: number): string[] {
  const sql = `SELECT ctid::text, "id"::text FROM scores WHERE ($1::text IS NULL) OR ctid > $1::tid ORDER BY ctid LIMIT ${limit}`;
  const ids: string[] = [];
  let cursor: string | null = null;
  for (;;) {
    const rows = query(sql, [cursor]);
    if (rows.length === 0) break;
    ids.push(...rows.map((row) => row[1] ?? ''));
    if (rows.length < limit) break;
    const next = rows[rows.length - 1]?.[0];
    if (!next || next === cursor) {
      throw new Error('Unqualified ctid paging did not advance');
    }
    cursor = next;
  }
  return ids;
}

describe('refresh paging against postgres', () => {
  let cluster: Awaited<ReturnType<typeof startCluster>> | undefined;

  beforeAll(async () => {
    cluster = await startCluster();
  }, 30_000);

  afterAll(() => {
    cluster?.stop();
  });

  function query(): Query {
    if (!cluster) throw new Error('Postgres cluster did not start');
    return cluster.query;
  }

  it('pages every id across the text and numeric sort boundary', async () => {
    const columns: PlannedColumn[] = [
      { name: 'id', formatType: 'integer', identityAlways: false },
      { name: 'label', formatType: 'text', identityAlways: false },
    ];
    query()('DROP TABLE IF EXISTS players');
    query()(
      'CREATE TABLE players (id integer PRIMARY KEY, label text NOT NULL)',
    );
    const values = boundaryIds.map((id) => `(${id}, 'p${id}')`).join(', ');
    query()(`INSERT INTO players (id, label) VALUES ${values}`);

    const broken = collectUnqualifiedKeyset(query(), 2);
    expect(broken.length).toBeLessThan(boundaryIds.length);
    expect(broken).not.toContain('2544');

    const seen: string[] = [];
    await readSourcePages(
      async (sql, params) => query()(sql, params),
      'players',
      columns,
      [columns[0]!],
      2,
      async (rows) => {
        for (const row of rows) seen.push(String(row[0]));
      },
    );

    expect(seen).toEqual(
      [...boundaryIds].sort((left, right) => left - right).map(String),
    );
  });

  it('pages every ctid row when text order and tid order disagree', async () => {
    const columns: PlannedColumn[] = [
      { name: 'id', formatType: 'integer', identityAlways: false },
      { name: 'value', formatType: 'integer', identityAlways: false },
    ];
    query()('DROP TABLE IF EXISTS scores');
    query()(
      'CREATE TABLE scores (id integer NOT NULL, value integer NOT NULL)',
    );
    query()(
      'INSERT INTO scores (id, value) SELECT g, g FROM generate_series(1, 30) AS g',
    );

    const textOrder = query()(
      'SELECT t.ctid::text FROM scores t ORDER BY t.ctid::text',
    ).map((row) => row[0]);
    const tidOrder = query()(
      'SELECT t.ctid::text FROM scores t ORDER BY t.ctid',
    ).map((row) => row[0]);
    expect(textOrder).not.toEqual(tidOrder);

    const broken = collectUnqualifiedCtid(query(), 3);
    expect(broken.length).toBeLessThan(30);

    const seen: string[] = [];
    await readSourcePages(
      async (sql, params) => query()(sql, params),
      'scores',
      columns,
      [],
      3,
      async (rows) => {
        for (const row of rows) seen.push(String(row[0]));
      },
    );
    const tidIds = query()('SELECT t.id::text FROM scores t ORDER BY t.ctid').map(
      (row) => row[0],
    );
    expect(seen).toEqual(tidIds);
    expect(seen).toHaveLength(30);
  });
});
