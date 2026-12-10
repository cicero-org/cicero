import { realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Pool, neonConfig, type PoolClient } from '@neondatabase/serverless';

// The app's neon() HTTP client cannot hold one interactive transaction across
// batched inserts. Pool, from the same driver, can.
const DEV_ENDPOINT_ID = 'ep-polished-violet-a5z53va9';

// User and auth tables. Never copied. transactions also points at players, so
// truncate cannot CASCADE.
export const FORBIDDEN_TABLES = [
  'users',
  'accounts',
  'sessions',
  'verifications',
  'follows',
  'transactions',
] as const;

// Public NBA reference tables, parents before children.
// server/db/schema/combine.ts: no column or FK to FORBIDDEN_TABLES.
export const CANDIDATE_TABLES = [
  'teams',
  'players',
  'player_stats',
  'player_averages',
  'cicero_scores',
] as const;

const MIGRATIONS_SCHEMA = 'drizzle';
const MIGRATIONS_TABLE = '__drizzle_migrations';
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const SAFE_TYPE = /^[a-zA-Z0-9_,"()[\] ]+$/;
const HOSTNAME =
  /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;

const USAGE = `Refresh Neon dev with public NBA reference data from production.

Usage:
  SOURCE_DATABASE_URL=<production-url> DEV_DATABASE_URL=<neon-dev-url> npx tsx scripts/refresh-dev-db.ts --yes
  SOURCE_DATABASE_URL=<production-url> DEV_DATABASE_URL=<neon-dev-url> npm run db:refresh-dev -- --yes

SOURCE_DATABASE_URL   Production Postgres URL. Read-only SELECTs only. Never printed.
DEV_DATABASE_URL      Neon dev URL. This script does not read DRIZZLE_DATABASE_URL.

The target host must be ${DEV_ENDPOINT_ID} on neon.tech (pooled or direct),
or --target-host=<hostname> must match it. Prints the target host.
Does not connect unless --yes is passed.`;

export type ForeignKeyColumn = {
  column: string;
  referencesColumn: string;
  nullable: boolean;
};

export type ForeignKey = {
  table: string;
  references: string;
  constraint: string;
  columns?: readonly ForeignKeyColumn[];
};

export type ForeignKeyCatalogRow = {
  table: string;
  references: string;
  constraint: string;
  column: string;
  referencesColumn: string;
  nullable: boolean;
};

export type LoadedParentKeys = ReadonlyMap<
  string,
  ReadonlyMap<string, ReadonlySet<string>>
>;

export type OrphanSkip = {
  parent: string;
  ids: string[];
};

export type OrphanFilterResult = {
  kept: unknown[][];
  skipped: number;
  missing: OrphanSkip[];
};

export const ORPHAN_ID_EXAMPLE_LIMIT = 5;

export const ORPHAN_PRODUCTION_NOTE =
  'Production has orphan rows worth investigating in cicero-scripts.';

export type ColumnPlanInput = {
  name: string;
  notNull: boolean;
  hasDefault: boolean;
  generated: boolean;
  identityAlways: boolean;
  formatType: string;
};

export type PlannedColumn = {
  name: string;
  formatType: string;
  identityAlways: boolean;
};

export type PartitionResult = {
  included: string[];
  excluded: { table: string; reason: string }[];
  blocked: { table: string; reason: string }[];
};

export type GuardDecision =
  | { ok: true; targetHost: string }
  | { ok: false; targetHost: string | null; reason: string };

type SqlClient = Pick<PoolClient, 'query'>;

const COLUMN_SQL = `
SELECT
  a.attname AS name,
  a.attnotnull AS not_null,
  (a.attgenerated <> '') AS generated,
  (a.attidentity = 'a') AS identity_always,
  (a.atthasdef OR a.attidentity <> '') AS has_default,
  format_type(a.atttypid, a.atttypmod) AS format_type
FROM pg_attribute a
JOIN pg_class c ON c.oid = a.attrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = $1
  AND c.relname = $2
  AND a.attnum > 0
  AND NOT a.attisdropped
ORDER BY a.attnum
`;

const FOREIGN_KEY_SQL = `
SELECT
  src.relname AS table_name,
  tgt.relname AS references_table,
  con.conname AS constraint_name,
  src_att.attname AS column_name,
  tgt_att.attname AS references_column,
  NOT src_att.attnotnull AS nullable
FROM pg_constraint con
JOIN pg_class src ON src.oid = con.conrelid
JOIN pg_namespace src_ns ON src_ns.oid = src.relnamespace
JOIN pg_class tgt ON tgt.oid = con.confrelid
JOIN pg_namespace tgt_ns ON tgt_ns.oid = tgt.relnamespace
CROSS JOIN LATERAL unnest(con.conkey, con.confkey)
  WITH ORDINALITY AS cols(src_attnum, tgt_attnum, ord)
JOIN pg_attribute src_att
  ON src_att.attrelid = src.oid
 AND src_att.attnum = cols.src_attnum
JOIN pg_attribute tgt_att
  ON tgt_att.attrelid = tgt.oid
 AND tgt_att.attnum = cols.tgt_attnum
WHERE con.contype = 'f'
  AND src_ns.nspname = 'public'
  AND src.relname = ANY($1::text[])
ORDER BY src.relname, con.conname, cols.ord
`;

const EXTERNAL_FK_SQL = `
SELECT
  src_ns.nspname AS schema_name,
  src.relname AS table_name,
  con.conname AS constraint_name,
  pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con
JOIN pg_class src ON src.oid = con.conrelid
JOIN pg_namespace src_ns ON src_ns.oid = src.relnamespace
JOIN pg_class tgt ON tgt.oid = con.confrelid
JOIN pg_namespace tgt_ns ON tgt_ns.oid = tgt.relnamespace
WHERE con.contype = 'f'
  AND tgt_ns.nspname = 'public'
  AND tgt.relname = ANY($1::text[])
  AND NOT (src_ns.nspname = 'public' AND src.relname = ANY($1::text[]))
`;

const PRIMARY_KEY_SQL = `
SELECT
  a.attname AS name,
  format_type(a.atttypid, a.atttypmod) AS format_type
FROM pg_index i
JOIN pg_class c ON c.oid = i.indrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN LATERAL generate_subscripts(i.indkey, 1) AS key_col(ord) ON true
JOIN pg_attribute a
  ON a.attrelid = c.oid
 AND a.attnum = i.indkey[key_col.ord]
WHERE i.indisprimary
  AND n.nspname = $1
  AND c.relname = $2
  AND i.indkey[key_col.ord] > 0
ORDER BY key_col.ord
`;

const TABLE_EXISTS_SQL = `
SELECT c.relname AS name
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = $1
  AND c.relkind IN ('r', 'p')
  AND c.relname = ANY($2::text[])
`;

export function quoteIdent(identifier: string): string {
  if (!IDENTIFIER.test(identifier)) {
    throw new Error('Refusing an unsafe SQL identifier');
  }
  return `"${identifier}"`;
}

export function assertFormatType(formatType: string): void {
  if (
    !SAFE_TYPE.test(formatType) ||
    formatType.includes('--') ||
    formatType.includes(';')
  ) {
    throw new Error('Refusing an unsafe Postgres type name');
  }
}

export function assertSourceSql(sqlText: string): void {
  const trimmed = sqlText.trim();
  if (trimmed.includes(';')) {
    throw new Error('Refusing multiple statements on the source database');
  }
  if (/^begin read only$/i.test(trimmed)) return;
  if (/^commit$/i.test(trimmed)) return;
  if (/^rollback$/i.test(trimmed)) return;
  if (/^select\b/i.test(trimmed)) return;
  throw new Error(
    'Refusing to run a non-SELECT statement on the source database',
  );
}

export function hostOf(connectionUrl: string): string | null {
  try {
    const parsed = new URL(connectionUrl);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.hostname;
  } catch {
    return null;
  }
}

export function isDevEndpointHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (!host.endsWith('.neon.tech')) return false;
  const label = host.split('.')[0] ?? '';
  return label === DEV_ENDPOINT_ID || label === `${DEV_ENDPOINT_ID}-pooler`;
}

export function sameDatabaseHost(left: string, right: string): boolean {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  if (a === b) return true;
  if (!a.endsWith('.neon.tech') || !b.endsWith('.neon.tech')) return false;
  const aLabel = a.split('.')[0]?.replace(/-pooler$/, '') ?? '';
  const bLabel = b.split('.')[0]?.replace(/-pooler$/, '') ?? '';
  return aLabel.length > 0 && aLabel === bLabel;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function urlsEqual(left: string, right: string): boolean {
  if (left === right) return true;
  let a: URL;
  let b: URL;
  try {
    a = new URL(left);
    b = new URL(right);
  } catch {
    return false;
  }
  return (
    a.protocol === b.protocol &&
    safeDecode(a.username) === safeDecode(b.username) &&
    safeDecode(a.password) === safeDecode(b.password) &&
    a.hostname.toLowerCase() === b.hostname.toLowerCase() &&
    a.port === b.port &&
    a.pathname === b.pathname &&
    a.search === b.search
  );
}

export function evaluateRefreshGuards(input: {
  sourceUrl: string | undefined;
  targetUrl: string | undefined;
  explicitTargetHost: string | undefined;
  yes: boolean;
}): GuardDecision {
  const source = input.sourceUrl?.trim() ?? '';
  const target = input.targetUrl?.trim() ?? '';
  if (!source) {
    return {
      ok: false,
      targetHost: null,
      reason: 'SOURCE_DATABASE_URL is not set',
    };
  }
  if (!target) {
    return {
      ok: false,
      targetHost: null,
      reason: 'DEV_DATABASE_URL is not set',
    };
  }

  const sourceHost = hostOf(source);
  const targetHost = hostOf(target);
  if (!sourceHost || !targetHost) {
    return {
      ok: false,
      targetHost,
      reason:
        'SOURCE_DATABASE_URL and DEV_DATABASE_URL must be postgres URLs with a host',
    };
  }
  if (urlsEqual(source, target)) {
    return {
      ok: false,
      targetHost,
      reason: 'Refusing: SOURCE_DATABASE_URL and DEV_DATABASE_URL are the same',
    };
  }
  if (sameDatabaseHost(sourceHost, targetHost)) {
    return {
      ok: false,
      targetHost,
      reason: 'Refusing: source and target use the same database host',
    };
  }

  const explicit = input.explicitTargetHost?.trim().toLowerCase();
  const allowed = explicit
    ? targetHost.toLowerCase() === explicit
    : isDevEndpointHost(targetHost);
  if (!allowed) {
    return {
      ok: false,
      targetHost,
      reason: explicit
        ? 'Refusing: target host does not match --target-host'
        : `Refusing: target host is not the Neon dev endpoint ${DEV_ENDPOINT_ID} (pooled or direct). Pass --target-host=<host> to override.`,
    };
  }
  if (!input.yes) {
    return {
      ok: false,
      targetHost,
      reason: 'Pass --yes to refresh this target',
    };
  }
  return { ok: true, targetHost };
}

export function parseArgs(argv: string[]): {
  yes: boolean;
  explicitTargetHost?: string;
} {
  let yes = false;
  let explicitTargetHost: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? '';
    if (arg === '--yes') {
      yes = true;
      continue;
    }
    let hostValue: string | undefined;
    if (arg === '--target-host') {
      hostValue = argv[index + 1];
      index += 1;
    } else if (arg.startsWith('--target-host=')) {
      hostValue = arg.slice('--target-host='.length);
    } else {
      throw new Error(`Unknown argument: ${safeArg(arg)}`);
    }
    if (explicitTargetHost !== undefined) {
      throw new Error('--target-host was passed more than once');
    }
    explicitTargetHost = normalizeHostArg(hostValue);
  }
  return { yes, explicitTargetHost };
}

function safeArg(arg: string): string {
  if (/postgres/i.test(arg) || arg.includes('://') || arg.includes('@')) {
    return '[redacted]';
  }
  return arg;
}

function normalizeHostArg(value: string | undefined): string {
  const host = value?.trim().toLowerCase() ?? '';
  if (!host || !HOSTNAME.test(host)) {
    throw new Error('--target-host must be a hostname, not a URL');
  }
  return host;
}

export function redact(message: string, secrets: readonly string[]): string {
  const pieces = new Set<string>();
  for (const secret of secrets) {
    if (secret.length >= 4) pieces.add(secret);
    try {
      const url = new URL(secret);
      for (const part of [url.password, url.username]) {
        const decoded = safeDecode(part);
        if (decoded.length >= 4) pieces.add(decoded);
        if (part.length >= 4) pieces.add(part);
      }
    } catch {
      // Not a URL. The raw secret is already included when it is long enough.
    }
  }
  const ordered = [...pieces].sort((a, b) => b.length - a.length);
  let out = message;
  for (const piece of ordered) {
    out = out.split(piece).join('[redacted]');
  }
  return out.replace(/postgres(?:ql)?:\/\/\S+/gi, 'postgresql://[redacted]');
}

export function partitionCopyTables(
  candidates: readonly string[],
  foreignKeys: readonly ForeignKey[],
  forbidden: readonly string[],
): PartitionResult {
  const candidateList = [...candidates];
  const candidateSet = new Set(candidateList);
  const forbiddenSet = new Set(forbidden);
  const excluded = new Map<string, string[]>();

  for (const table of candidateList) {
    if (forbiddenSet.has(table)) {
      excluded.set(table, ['user or auth table']);
    }
  }
  for (const key of foreignKeys) {
    if (!candidateSet.has(key.table) || !forbiddenSet.has(key.references)) {
      continue;
    }
    const reasons = excluded.get(key.table) ?? [];
    reasons.push(`foreign key ${key.constraint} references ${key.references}`);
    excluded.set(key.table, reasons);
  }

  const prelim = candidateList.filter((table) => !excluded.has(table));
  const blocked = new Map<string, string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const table of prelim) {
      if (blocked.has(table)) continue;
      for (const key of foreignKeys) {
        if (key.table !== table) continue;
        if (key.references === table) {
          throw new Error(`${table} has a self-referential foreign key`);
        }
        const parentOut =
          excluded.has(key.references) || blocked.has(key.references);
        if (candidateSet.has(key.references) && parentOut) {
          blocked.set(
            table,
            `references ${key.references}, which is not being copied`,
          );
          changed = true;
          break;
        }
      }
    }
  }

  const includedNames = prelim.filter((table) => !blocked.has(table));
  return {
    included: topoSort(includedNames, foreignKeys, candidateList),
    excluded: candidateList
      .filter((table) => excluded.has(table))
      .map((table) => ({
        table,
        reason: excluded.get(table)?.join('; ') ?? 'excluded',
      })),
    blocked: candidateList
      .filter((table) => blocked.has(table))
      .map((table) => ({
        table,
        reason: blocked.get(table) ?? 'blocked',
      })),
  };
}

function topoSort(
  tables: readonly string[],
  foreignKeys: readonly ForeignKey[],
  preference: readonly string[],
): string[] {
  const rank = new Map(preference.map((table, index) => [table, index]));
  const remaining = new Set(tables);
  const incoming = new Map<string, Set<string>>();
  for (const table of tables) incoming.set(table, new Set());
  for (const key of foreignKeys) {
    if (!remaining.has(key.table) || !remaining.has(key.references)) continue;
    if (key.table === key.references) {
      throw new Error(`${key.table} has a self-referential foreign key`);
    }
    incoming.get(key.table)?.add(key.references);
  }

  const ordered: string[] = [];
  while (remaining.size > 0) {
    const ready = [...remaining]
      .filter((table) =>
        [...(incoming.get(table) ?? [])].every(
          (parent) => !remaining.has(parent),
        ),
      )
      .sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0));
    const next = ready[0];
    if (!next) {
      throw new Error('Foreign keys among copied tables form a cycle');
    }
    ordered.push(next);
    remaining.delete(next);
  }
  return ordered;
}

export function assertCopyPlan(partition: PartitionResult): void {
  if (partition.blocked.length > 0) {
    throw new Error('Refusing to copy a subset that would break foreign keys');
  }
  if (partition.included.length === 0) {
    throw new Error('No reference tables left to copy');
  }
}

export function groupForeignKeyRows(
  rows: readonly ForeignKeyCatalogRow[],
): ForeignKey[] {
  const grouped = new Map<
    string,
    ForeignKey & { columns: ForeignKeyColumn[] }
  >();
  for (const row of rows) {
    const id = `${row.table}:${row.constraint}:${row.references}`;
    let key = grouped.get(id);
    if (!key) {
      key = {
        table: row.table,
        references: row.references,
        constraint: row.constraint,
        columns: [],
      };
      grouped.set(id, key);
    }
    if (
      key.columns.some(
        (column) =>
          column.column === row.column &&
          column.referencesColumn === row.referencesColumn,
      )
    ) {
      continue;
    }
    key.columns.push({
      column: row.column,
      referencesColumn: row.referencesColumn,
      nullable: row.nullable,
    });
  }
  return [...grouped.values()];
}

function columnIndex(
  columns: readonly { name: string }[],
  name: string,
): number {
  const index = columns.findIndex((column) => column.name === name);
  if (index < 0) {
    throw new Error(`Copied rows are missing foreign key column ${name}`);
  }
  return index;
}

function isNullForeignKeyValue(value: unknown): boolean {
  return value === null || value === undefined;
}

function foreignKeyText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Foreign key value has an unsupported type');
    }
    return String(value);
  }
  if (typeof value === 'bigint') return value.toString();
  throw new Error('Foreign key value has an unsupported type');
}

function addOrphanExample(
  missing: Map<string, string[]>,
  parent: string,
  id: string,
): void {
  let ids = missing.get(parent);
  if (!ids) {
    ids = [];
    missing.set(parent, ids);
  }
  if (ids.length >= ORPHAN_ID_EXAMPLE_LIMIT) return;
  if (ids.includes(id)) return;
  ids.push(id);
}

export function filterOrphanRows(
  rows: readonly (readonly unknown[])[],
  columns: readonly { name: string }[],
  foreignKeys: readonly {
    references: string;
    columns: readonly ForeignKeyColumn[];
  }[],
  loadedParents: LoadedParentKeys,
): OrphanFilterResult {
  const checks = foreignKeys.map((key) => {
    if (key.columns.length === 0) {
      throw new Error(`Foreign key to ${key.references} is missing columns`);
    }
    return {
      references: key.references,
      columns: key.columns.map((column) => ({
        ...column,
        index: columnIndex(columns, column.column),
      })),
    };
  });

  const kept: unknown[][] = [];
  let skipped = 0;
  const missing = new Map<string, string[]>();

  for (const row of rows) {
    let orphan = false;
    for (const key of checks) {
      const values = key.columns.map((column) => ({
        column,
        value: row[column.index],
      }));
      // MATCH SIMPLE: a NULL foreign-key column is not an orphan. Nullable
      // NULLs are copied. A NULL in a NOT NULL column is left for the insert
      // so that constraint still rolls the transaction back.
      if (values.some((item) => isNullForeignKeyValue(item.value))) continue;
      if (!loadedParents.has(key.references)) {
        throw new Error(
          `Cannot filter references to ${key.references} before that table is loaded`,
        );
      }
      for (const item of values) {
        const id = foreignKeyText(item.value);
        const parents = loadedParents
          .get(key.references)
          ?.get(item.column.referencesColumn);
        if (!parents) {
          throw new Error(
            `No loaded keys for ${key.references}.${item.column.referencesColumn}`,
          );
        }
        if (parents.has(id)) continue;
        orphan = true;
        addOrphanExample(missing, key.references, id);
      }
    }
    if (orphan) {
      skipped += 1;
      continue;
    }
    kept.push([...row]);
  }

  return {
    kept,
    skipped,
    missing: [...missing.entries()].map(([parent, ids]) => ({ parent, ids })),
  };
}

export function rememberLoadedParentKeys(
  loadedParents: Map<string, Map<string, Set<string>>>,
  table: string,
  columns: readonly { name: string }[],
  rows: readonly (readonly unknown[])[],
  referencedColumns: readonly string[],
): void {
  if (referencedColumns.length === 0) return;
  let byColumn = loadedParents.get(table);
  if (!byColumn) {
    byColumn = new Map();
    loadedParents.set(table, byColumn);
  }
  const idsByColumn = byColumn;
  const positions = referencedColumns.map((name) => {
    const index = columnIndex(columns, name);
    let ids = idsByColumn.get(name);
    if (!ids) {
      ids = new Set();
      idsByColumn.set(name, ids);
    }
    return { index, ids };
  });
  for (const row of rows) {
    for (const position of positions) {
      const value = row[position.index];
      if (isNullForeignKeyValue(value)) continue;
      position.ids.add(foreignKeyText(value));
    }
  }
}

export function formatTableLoadLine(
  table: string,
  loaded: number,
  skipped: number,
  missing: readonly OrphanSkip[],
): string {
  const counts = `${table}: loaded ${loaded}, skipped ${skipped} orphan rows`;
  if (skipped === 0) return counts;
  const parents = missing.map((entry) => entry.parent).join(', ') || 'unknown';
  return `${counts} (missing ${parents})`;
}

export function formatMissingParentIds(
  parent: string,
  ids: readonly string[],
): string {
  return `Example missing ${parent} ids: ${ids.join(', ')}`;
}

export type RefreshCount = {
  table: string;
  source: number;
  target: number;
  skipped: number;
};

export function formatRefreshCount(row: RefreshCount): string {
  return `${row.table}: source ${row.source}, target ${row.target}, skipped ${row.skipped}`;
}

export function refreshCountError(
  rows: readonly RefreshCount[],
): string | null {
  const bad = rows.filter((row) => row.source !== row.target + row.skipped);
  if (bad.length === 0) return null;
  return `Refresh row counts do not match: ${bad.map(formatRefreshCount).join('; ')}`;
}

export function referencedColumnsOf(
  table: string,
  foreignKeys: readonly ForeignKey[],
  copiedTables: ReadonlySet<string>,
): string[] {
  const names: string[] = [];
  for (const key of foreignKeys) {
    if (key.references !== table || !copiedTables.has(key.table)) continue;
    for (const column of key.columns ?? []) {
      if (!names.includes(column.referencesColumn)) {
        names.push(column.referencesColumn);
      }
    }
  }
  return names;
}

export function orphanKeysFor(
  table: string,
  foreignKeys: readonly ForeignKey[],
  copiedTables: ReadonlySet<string>,
): { references: string; columns: readonly ForeignKeyColumn[] }[] {
  const keys: { references: string; columns: readonly ForeignKeyColumn[] }[] =
    [];
  for (const key of foreignKeys) {
    if (key.table !== table || !copiedTables.has(key.references)) continue;
    if (!key.columns?.length) {
      throw new Error(
        `Foreign key ${key.constraint} on ${table} is missing column metadata`,
      );
    }
    keys.push({ references: key.references, columns: key.columns });
  }
  return keys;
}

function mergeOrphanSkips(
  into: Map<string, string[]>,
  extra: readonly OrphanSkip[],
): void {
  for (const entry of extra) {
    let ids = into.get(entry.parent);
    if (!ids) {
      ids = [];
      into.set(entry.parent, ids);
    }
    for (const id of entry.ids) {
      if (ids.length >= ORPHAN_ID_EXAMPLE_LIMIT) break;
      if (!ids.includes(id)) ids.push(id);
    }
  }
}

export function planColumns(
  table: string,
  source: readonly ColumnPlanInput[],
  target: readonly ColumnPlanInput[],
): PlannedColumn[] {
  const targetByName = new Map(target.map((column) => [column.name, column]));
  const sourceNames = new Set(source.map((column) => column.name));

  for (const column of source) {
    if (column.generated) continue;
    if (!targetByName.has(column.name)) {
      throw new Error(`Target ${table} is missing column ${column.name}`);
    }
  }
  for (const column of target) {
    if (column.generated || sourceNames.has(column.name)) continue;
    if (column.notNull && !column.hasDefault && !column.identityAlways) {
      throw new Error(
        `Target ${table} column ${column.name} is NOT NULL without a default and is not on the source`,
      );
    }
  }

  const columns: PlannedColumn[] = [];
  for (const column of source) {
    if (column.generated) continue;
    const targetColumn = targetByName.get(column.name);
    if (!targetColumn || targetColumn.generated) continue;
    assertFormatType(targetColumn.formatType);
    columns.push({
      name: column.name,
      formatType: targetColumn.formatType,
      identityAlways: targetColumn.identityAlways,
    });
  }
  if (columns.length === 0) {
    throw new Error(`No columns to copy for ${table}`);
  }
  return columns;
}

export function insertSql(
  schema: string,
  table: string,
  columns: readonly PlannedColumn[],
  rowCount: number,
): { text: string; parameterCount: number } {
  if (rowCount < 1) throw new Error('Refusing to build an empty insert');
  if (columns.length === 0) throw new Error(`No columns to copy for ${table}`);
  const overriding = columns.some((column) => column.identityAlways)
    ? ' OVERRIDING SYSTEM VALUE'
    : '';
  const columnSql = columns.map((column) => quoteIdent(column.name)).join(', ');
  const tuples: string[] = [];
  let parameter = 1;
  for (let row = 0; row < rowCount; row += 1) {
    const slots = columns.map((column) => {
      assertFormatType(column.formatType);
      const placeholder = `$${parameter}::${column.formatType}`;
      parameter += 1;
      return placeholder;
    });
    tuples.push(`(${slots.join(', ')})`);
  }
  return {
    text: `INSERT INTO ${quoteIdent(schema)}.${quoteIdent(table)} (${columnSql})${overriding} VALUES ${tuples.join(', ')}`,
    parameterCount: parameter - 1,
  };
}

export function truncateSql(tables: readonly string[]): string {
  if (tables.length === 0) throw new Error('No tables to truncate');
  const list = tables
    .map((table) => `${quoteIdent('public')}.${quoteIdent(table)}`)
    .join(', ');
  return `TRUNCATE TABLE ${list} RESTART IDENTITY`;
}

export function dropConstraintSql(
  schema: string,
  table: string,
  constraint: string,
): string {
  return `ALTER TABLE ${quoteIdent(schema)}.${quoteIdent(table)} DROP CONSTRAINT ${quoteIdent(constraint)}`;
}

export function assertForeignKeyDefinition(definition: string): void {
  const trimmed = definition.trim();
  if (!/^FOREIGN KEY\s*\([^)]+\)\s*REFERENCES\s+/i.test(trimmed)) {
    throw new Error(
      'Refusing to restore a constraint that is not a foreign key',
    );
  }
  if (/[;]|--|\/\*|\*\//.test(trimmed)) {
    throw new Error('Refusing to restore a foreign key with unexpected SQL');
  }
}

export function addConstraintSql(
  schema: string,
  table: string,
  constraint: string,
  definition: string,
): string {
  assertForeignKeyDefinition(definition);
  return `ALTER TABLE ${quoteIdent(schema)}.${quoteIdent(table)} ADD CONSTRAINT ${quoteIdent(constraint)} ${definition.trim()}`;
}

function batchSizeFor(columnCount: number): number {
  return Math.max(1, Math.min(400, Math.floor(60000 / columnCount)));
}

function asBoolean(value: unknown): boolean {
  if (value === true || value === 't' || value === 'true') return true;
  if (value === false || value === 'f' || value === 'false') return false;
  throw new Error('Expected a boolean from the catalog query');
}

function asString(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Expected ${key} from the catalog query`);
  }
  return value;
}

function asCount(value: unknown): number {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value);
    if (Number.isSafeInteger(parsed)) return parsed;
  }
  throw new Error('Expected a row count from the database');
}

async function rowsOf(
  client: SqlClient,
  text: string,
  values?: unknown[],
): Promise<Record<string, unknown>[]> {
  const result = await client.query(text, values as never[]);
  return result.rows as Record<string, unknown>[];
}

async function readSource(
  client: SqlClient,
  text: string,
  values?: unknown[],
): Promise<Record<string, unknown>[]> {
  assertSourceSql(text);
  return rowsOf(client, text, values);
}

async function readSourceArrays(
  client: SqlClient,
  text: string,
  values?: readonly unknown[],
): Promise<unknown[][]> {
  assertSourceSql(text);
  const result = await client.query({
    text,
    values: values as never[],
    rowMode: 'array',
  });
  return result.rows as unknown[][];
}

async function writeTarget(
  client: SqlClient,
  text: string,
  values?: unknown[],
): Promise<void> {
  await client.query(text, values as never[]);
}

function mapColumn(row: Record<string, unknown>): ColumnPlanInput {
  return {
    name: asString(row, 'name'),
    notNull: asBoolean(row.not_null),
    hasDefault: asBoolean(row.has_default),
    generated: asBoolean(row.generated),
    identityAlways: asBoolean(row.identity_always),
    formatType: asString(row, 'format_type'),
  };
}

async function loadColumns(
  client: SqlClient,
  schema: string,
  table: string,
  source: boolean,
): Promise<ColumnPlanInput[]> {
  const rows = source
    ? await readSource(client, COLUMN_SQL, [schema, table])
    : await rowsOf(client, COLUMN_SQL, [schema, table]);
  return rows.map(mapColumn);
}

async function countRows(
  client: SqlClient,
  schema: string,
  table: string,
  source: boolean,
): Promise<number> {
  const text = `SELECT count(*)::text AS count FROM ${quoteIdent(schema)}.${quoteIdent(table)}`;
  const rows = source
    ? await readSource(client, text)
    : await rowsOf(client, text);
  return asCount(rows[0]?.count);
}

async function insertRows(
  client: SqlClient,
  schema: string,
  table: string,
  columns: readonly PlannedColumn[],
  rows: readonly (readonly unknown[])[],
): Promise<void> {
  if (rows.length === 0) return;
  const size = batchSizeFor(columns.length);
  for (let offset = 0; offset < rows.length; offset += size) {
    const batch = rows.slice(offset, offset + size);
    const statement = insertSql(schema, table, columns, batch.length);
    const values = batch.flat();
    if (values.length !== statement.parameterCount) {
      throw new Error(
        `Internal error: parameter mismatch for ${schema}.${table}`,
      );
    }
    await writeTarget(client, statement.text, values);
  }
}

async function resetSequences(
  client: SqlClient,
  schema: string,
  table: string,
  columns: readonly PlannedColumn[],
): Promise<void> {
  for (const column of columns) {
    const found = await rowsOf(
      client,
      'SELECT pg_get_serial_sequence($1, $2) AS seq',
      [`${schema}.${table}`, column.name],
    );
    const sequence = found[0]?.seq;
    if (typeof sequence !== 'string' || !/^[A-Za-z0-9_."]+$/.test(sequence)) {
      continue;
    }
    const maxRows = await rowsOf(
      client,
      `SELECT MAX(${quoteIdent(column.name)})::text AS max_id FROM ${quoteIdent(schema)}.${quoteIdent(table)}`,
    );
    const maxId = maxRows[0]?.max_id;
    if (typeof maxId !== 'string') {
      await writeTarget(client, 'SELECT setval($1::regclass, 1, false)', [
        sequence,
      ]);
      continue;
    }
    await writeTarget(client, 'SELECT setval($1::regclass, $2::bigint, true)', [
      sequence,
      maxId,
    ]);
  }
}

type SavedConstraint = {
  schema: string;
  table: string;
  constraint: string;
  definition: string;
};

async function detachExternalForeignKeys(
  client: SqlClient,
  tables: readonly string[],
): Promise<SavedConstraint[]> {
  const rows = await rowsOf(client, EXTERNAL_FK_SQL, [tables]);
  const saved = rows.map((row) => {
    const definition = asString(row, 'definition');
    assertForeignKeyDefinition(definition);
    return {
      schema: asString(row, 'schema_name'),
      table: asString(row, 'table_name'),
      constraint: asString(row, 'constraint_name'),
      definition,
    };
  });

  const locked = new Set<string>();
  for (const constraint of saved) {
    const key = `${constraint.schema}.${constraint.table}`;
    if (!locked.has(key)) {
      await writeTarget(
        client,
        `LOCK TABLE ${quoteIdent(constraint.schema)}.${quoteIdent(constraint.table)} IN ACCESS EXCLUSIVE MODE`,
      );
      locked.add(key);
    }
    const count = await countRows(
      client,
      constraint.schema,
      constraint.table,
      false,
    );
    if (count > 0) {
      throw new Error(
        `Refusing to refresh: ${constraint.schema}.${constraint.table} has ${count} rows referencing copied tables. Those rows are not reference data and will not be deleted.`,
      );
    }
  }

  for (const constraint of saved) {
    await writeTarget(
      client,
      dropConstraintSql(
        constraint.schema,
        constraint.table,
        constraint.constraint,
      ),
    );
  }
  return saved;
}

async function restoreForeignKeys(
  client: SqlClient,
  constraints: readonly SavedConstraint[],
): Promise<void> {
  for (const constraint of constraints) {
    await writeTarget(
      client,
      addConstraintSql(
        constraint.schema,
        constraint.table,
        constraint.constraint,
        constraint.definition,
      ),
    );
  }
}

const PAGE_ALIAS = 'src';

function selectList(
  columns: readonly PlannedColumn[],
  alias?: string,
): string {
  const prefix = alias ? `${quoteIdent(alias)}.` : '';
  return columns
    .map((column) => `${prefix}${quoteIdent(column.name)}::text`)
    .join(', ');
}

function qualifiedName(name: string): string {
  return `${quoteIdent(PAGE_ALIAS)}.${quoteIdent(name)}`;
}

export function keysetSelectSql(
  schema: string,
  table: string,
  columns: readonly PlannedColumn[],
  key: readonly PlannedColumn[],
  limit: number,
): string {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('Refusing an invalid page size');
  }
  if (key.length === 0) throw new Error(`No key columns for ${table}`);
  const selected = selectList(columns, PAGE_ALIAS);
  const order = key.map((column) => qualifiedName(column.name)).join(', ');
  const compared = key
    .map((column, index) => {
      assertFormatType(column.formatType);
      return `$${index + 1}::${column.formatType}`;
    })
    .join(', ');
  const left =
    key.length === 1
      ? qualifiedName(key[0]?.name ?? '')
      : `(${key.map((column) => qualifiedName(column.name)).join(', ')})`;
  const right = key.length === 1 ? compared : `(${compared})`;
  return `SELECT ${selected} FROM ${quoteIdent(schema)}.${quoteIdent(table)} ${quoteIdent(PAGE_ALIAS)} WHERE ($1::text IS NULL) OR ${left} > ${right} ORDER BY ${order} LIMIT ${limit}`;
}

export function ctidSelectSql(
  schema: string,
  table: string,
  columns: readonly PlannedColumn[],
  limit: number,
): string {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('Refusing an invalid page size');
  }
  const ctid = qualifiedName('ctid');
  return `SELECT ${ctid}::text, ${selectList(columns, PAGE_ALIAS)} FROM ${quoteIdent(schema)}.${quoteIdent(table)} ${quoteIdent(PAGE_ALIAS)} WHERE ($1::text IS NULL) OR ${ctid} > $1::tid ORDER BY ${ctid} LIMIT ${limit}`;
}

function pageCursorValue(value: unknown, table: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Paging key for ${table} was empty`);
  }
  return value;
}

function usesCtidPaging(
  columns: readonly PlannedColumn[],
  key: readonly PlannedColumn[],
): boolean {
  return (
    key.length === 0 ||
    key.some(
      (column) => !columns.some((planned) => planned.name === column.name),
    )
  );
}

function sourcePageParams(
  useCtid: boolean,
  key: readonly PlannedColumn[],
  cursor: readonly string[] | null,
): unknown[] {
  if (useCtid) return [cursor?.[0] ?? null];
  return [...(cursor ?? key.map(() => null))];
}

function nextSourceCursor(
  table: string,
  columns: readonly PlannedColumn[],
  key: readonly PlannedColumn[],
  useCtid: boolean,
  lastRow: readonly unknown[],
): string[] {
  if (useCtid) return [pageCursorValue(lastRow[0], table)];
  return key.map((column) => {
    const index = columns.findIndex((item) => item.name === column.name);
    return pageCursorValue(lastRow[index], table);
  });
}

export async function readSourcePages(
  query: (sql: string, params: readonly unknown[]) => Promise<unknown[][]>,
  table: string,
  columns: readonly PlannedColumn[],
  key: readonly PlannedColumn[],
  limit: number,
  onPage: (dataRows: unknown[][]) => Promise<void>,
): Promise<void> {
  const useCtid = usesCtidPaging(columns, key);
  let cursor: string[] | null = null;
  for (;;) {
    const statement = useCtid
      ? ctidSelectSql('public', table, columns, limit)
      : keysetSelectSql('public', table, columns, key, limit);
    const fetched = await query(
      statement,
      sourcePageParams(useCtid, key, cursor),
    );
    if (fetched.length === 0) break;
    const dataRows = useCtid ? fetched.map((row) => row.slice(1)) : fetched;
    await onPage(dataRows);
    if (fetched.length < limit) break;
    const next = nextSourceCursor(
      table,
      columns,
      key,
      useCtid,
      fetched[fetched.length - 1] ?? [],
    );
    const previous: string[] | null = cursor;
    if (
      previous &&
      next.every((value, index) => value === previous[index])
    ) {
      throw new Error(`Paging did not advance for ${table}`);
    }
    cursor = next;
  }
}

async function loadPrimaryKey(
  client: SqlClient,
  schema: string,
  table: string,
): Promise<PlannedColumn[]> {
  const rows = await readSource(client, PRIMARY_KEY_SQL, [schema, table]);
  return rows.map((row) => ({
    name: asString(row, 'name'),
    formatType: asString(row, 'format_type'),
    identityAlways: false,
  }));
}

async function copyTable(
  source: SqlClient,
  target: SqlClient,
  table: string,
  columns: readonly PlannedColumn[],
  key: readonly PlannedColumn[],
  copy: {
    foreignKeys: readonly ForeignKey[];
    copiedTables: readonly string[];
    loadedParents: Map<string, Map<string, Set<string>>>;
  },
): Promise<{ loaded: number; skipped: number; missing: OrphanSkip[] }> {
  const copiedTables = new Set(copy.copiedTables);
  const refs = orphanKeysFor(table, copy.foreignKeys, copiedTables);
  const recordColumns = referencedColumnsOf(
    table,
    copy.foreignKeys,
    copiedTables,
  );
  rememberLoadedParentKeys(
    copy.loadedParents,
    table,
    columns,
    [],
    recordColumns,
  );

  const size = batchSizeFor(columns.length + key.length);
  let loaded = 0;
  let skipped = 0;
  const missing = new Map<string, string[]>();

  await readSourcePages(
    (statement, params) => readSourceArrays(source, statement, params),
    table,
    columns,
    key,
    size,
    async (dataRows) => {
      const filtered = filterOrphanRows(
        dataRows,
        columns,
        refs,
        copy.loadedParents,
      );
      await insertRows(target, 'public', table, columns, filtered.kept);
      rememberLoadedParentKeys(
        copy.loadedParents,
        table,
        columns,
        filtered.kept,
        recordColumns,
      );
      loaded += filtered.kept.length;
      skipped += filtered.skipped;
      mergeOrphanSkips(missing, filtered.missing);
    },
  );

  await resetSequences(target, 'public', table, columns);
  return {
    loaded,
    skipped,
    missing: [...missing.entries()].map(([parent, ids]) => ({ parent, ids })),
  };
}

async function withTransaction<T>(
  client: SqlClient,
  mode: 'read-only' | 'write',
  fn: () => Promise<T>,
): Promise<T> {
  if (mode === 'read-only') {
    await readSource(client, 'BEGIN READ ONLY');
  } else {
    await writeTarget(client, 'BEGIN');
  }
  try {
    const value = await fn();
    if (mode === 'read-only') await readSource(client, 'COMMIT');
    else await writeTarget(client, 'COMMIT');
    return value;
  } catch (error) {
    if (mode === 'read-only') {
      await readSource(client, 'ROLLBACK').catch(() => undefined);
    } else {
      await writeTarget(client, 'ROLLBACK').catch(() => undefined);
    }
    throw error;
  }
}

async function baselineMigrations(
  source: SqlClient,
  target: SqlClient,
): Promise<void> {
  const sourceExists = await withTransaction(source, 'read-only', async () => {
    const rows = await readSource(source, TABLE_EXISTS_SQL, [
      MIGRATIONS_SCHEMA,
      [MIGRATIONS_TABLE],
    ]);
    return rows.some((row) => row.name === MIGRATIONS_TABLE);
  });
  if (!sourceExists) {
    throw new Error(
      'Source is missing drizzle.__drizzle_migrations, so dev cannot be baselined',
    );
  }

  const sourceColumns = await withTransaction(source, 'read-only', () =>
    loadColumns(source, MIGRATIONS_SCHEMA, MIGRATIONS_TABLE, true),
  );

  await withTransaction(target, 'write', async () => {
    await writeTarget(
      target,
      `CREATE SCHEMA IF NOT EXISTS ${quoteIdent(MIGRATIONS_SCHEMA)}`,
    );
    await writeTarget(
      target,
      `CREATE TABLE IF NOT EXISTS ${quoteIdent(MIGRATIONS_SCHEMA)}.${quoteIdent(MIGRATIONS_TABLE)} (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint
      )`,
    );
    const targetColumns = await loadColumns(
      target,
      MIGRATIONS_SCHEMA,
      MIGRATIONS_TABLE,
      false,
    );
    const columns = planColumns(
      `${MIGRATIONS_SCHEMA}.${MIGRATIONS_TABLE}`,
      sourceColumns,
      targetColumns,
    );
    const existing = await countRows(
      target,
      MIGRATIONS_SCHEMA,
      MIGRATIONS_TABLE,
      false,
    );
    if (existing > 0) {
      console.log(
        `Migration baseline: skipped (${existing} rows already on target)`,
      );
      return;
    }

    const copied = await withTransaction(source, 'read-only', async () => {
      const sourceCount = await countRows(
        source,
        MIGRATIONS_SCHEMA,
        MIGRATIONS_TABLE,
        true,
      );
      const rows = await readSourceArrays(
        source,
        `SELECT ${selectList(columns)} FROM ${quoteIdent(MIGRATIONS_SCHEMA)}.${quoteIdent(MIGRATIONS_TABLE)} ORDER BY 1`,
      );
      await insertRows(
        target,
        MIGRATIONS_SCHEMA,
        MIGRATIONS_TABLE,
        columns,
        rows,
      );
      const targetCount = await countRows(
        target,
        MIGRATIONS_SCHEMA,
        MIGRATIONS_TABLE,
        false,
      );
      const report: RefreshCount = {
        table: `${MIGRATIONS_SCHEMA}.${MIGRATIONS_TABLE}`,
        source: sourceCount,
        target: targetCount,
        skipped: 0,
      };
      console.log(formatRefreshCount(report));
      const mismatch = refreshCountError([report]);
      if (mismatch) throw new Error(mismatch);
      return rows.length;
    });
    await resetSequences(target, MIGRATIONS_SCHEMA, MIGRATIONS_TABLE, columns);
    if (copied === 0) {
      console.log(
        'Migration baseline: source drizzle.__drizzle_migrations is empty; target left empty',
      );
      return;
    }
    console.log(
      `Migration baseline: copied ${copied} rows into drizzle.__drizzle_migrations`,
    );
  });
}

function logPlan(partition: PartitionResult): void {
  console.log(`Copying: ${partition.included.join(', ')}`);
  if (partition.excluded.length === 0) {
    console.log('Excluded candidates: none');
  } else {
    console.log('Excluded candidates:');
    for (const entry of partition.excluded) {
      console.log(`- ${entry.table}: ${entry.reason}`);
    }
  }
  for (const entry of partition.blocked) {
    console.log(`- ${entry.table}: ${entry.reason}`);
  }
}

function mapForeignKeyCatalogRow(
  row: Record<string, unknown>,
): ForeignKeyCatalogRow {
  return {
    table: asString(row, 'table_name'),
    references: asString(row, 'references_table'),
    constraint: asString(row, 'constraint_name'),
    column: asString(row, 'column_name'),
    referencesColumn: asString(row, 'references_column'),
    nullable: asBoolean(row.nullable),
  };
}

async function loadForeignKeys(
  client: SqlClient,
  source: boolean,
): Promise<ForeignKey[]> {
  const rows = source
    ? await readSource(client, FOREIGN_KEY_SQL, [[...CANDIDATE_TABLES]])
    : await rowsOf(client, FOREIGN_KEY_SQL, [[...CANDIDATE_TABLES]]);
  return groupForeignKeyRows(rows.map(mapForeignKeyCatalogRow));
}

async function copyReferenceData(
  source: SqlClient,
  target: SqlClient,
): Promise<void> {
  const sourceTables = await withTransaction(source, 'read-only', async () => {
    const rows = await readSource(source, TABLE_EXISTS_SQL, [
      'public',
      [...CANDIDATE_TABLES],
    ]);
    return new Set(rows.map((row) => asString(row, 'name')));
  });
  const targetTables = new Set(
    (
      await rowsOf(target, TABLE_EXISTS_SQL, ['public', [...CANDIDATE_TABLES]])
    ).map((row) => asString(row, 'name')),
  );
  for (const table of CANDIDATE_TABLES) {
    if (!sourceTables.has(table)) {
      throw new Error(`Source is missing public.${table}`);
    }
    if (!targetTables.has(table)) {
      throw new Error(`Target is missing public.${table}`);
    }
  }

  const sourceKeys = await withTransaction(source, 'read-only', () =>
    loadForeignKeys(source, true),
  );
  const targetKeys = await loadForeignKeys(target, false);
  const seen = new Set<string>();
  const foreignKeys: ForeignKey[] = [];
  for (const key of [...sourceKeys, ...targetKeys]) {
    const id = `${key.table}:${key.constraint}:${key.references}`;
    if (seen.has(id)) continue;
    seen.add(id);
    foreignKeys.push(key);
  }

  const partition = partitionCopyTables(
    CANDIDATE_TABLES,
    foreignKeys,
    FORBIDDEN_TABLES,
  );
  logPlan(partition);
  assertCopyPlan(partition);

  const plans = new Map<string, PlannedColumn[]>();
  const keys = new Map<string, PlannedColumn[]>();
  for (const table of partition.included) {
    const sourceColumns = await withTransaction(source, 'read-only', () =>
      loadColumns(source, 'public', table, true),
    );
    const targetColumns = await loadColumns(target, 'public', table, false);
    plans.set(table, planColumns(table, sourceColumns, targetColumns));
    keys.set(
      table,
      await withTransaction(source, 'read-only', () =>
        loadPrimaryKey(source, 'public', table),
      ),
    );
  }

  // CASCADE would also truncate transactions, which references players and
  // player_stats. Drop those foreign keys only when the referencing tables
  // are empty, truncate the copy set, then add the keys back before commit.
  const copiedTables = new Set(partition.included);
  for (const table of partition.included) {
    const columns = plans.get(table) ?? [];
    const refs = orphanKeysFor(table, foreignKeys, copiedTables);
    const required = new Set([
      ...referencedColumnsOf(table, foreignKeys, copiedTables),
      ...refs.flatMap((key) => key.columns.map((column) => column.column)),
    ]);
    for (const name of required) {
      if (!columns.some((column) => column.name === name)) {
        throw new Error(`Copied rows are missing foreign key column ${name}`);
      }
    }
  }
  let restored = 0;
  await withTransaction(source, 'read-only', () =>
    withTransaction(target, 'write', async () => {
      await writeTarget(target, "SET LOCAL lock_timeout = '15s'");
      await writeTarget(target, "SET LOCAL statement_timeout = '30min'");
      await writeTarget(target, 'SET LOCAL search_path TO public');
      const detached = await detachExternalForeignKeys(
        target,
        partition.included,
      );
      await writeTarget(target, truncateSql(partition.included));
      const loadedParents = new Map<string, Map<string, Set<string>>>();
      const skippedByTable = new Map<string, number>();
      let skippedOrphans = false;
      for (const table of partition.included) {
        const columns = plans.get(table);
        const key = keys.get(table);
        if (!columns || !key)
          throw new Error(`Missing column plan for ${table}`);
        const copied = await copyTable(source, target, table, columns, key, {
          foreignKeys,
          copiedTables: partition.included,
          loadedParents,
        });
        skippedByTable.set(table, copied.skipped);
        console.log(
          formatTableLoadLine(
            table,
            copied.loaded,
            copied.skipped,
            copied.missing,
          ),
        );
        if (copied.skipped === 0) continue;
        skippedOrphans = true;
        for (const entry of copied.missing) {
          if (entry.ids.length === 0) continue;
          console.log(formatMissingParentIds(entry.parent, entry.ids));
        }
      }
      if (skippedOrphans) console.log(ORPHAN_PRODUCTION_NOTE);
      console.log('Row counts:');
      const counts: RefreshCount[] = [];
      for (const table of partition.included) {
        const row: RefreshCount = {
          table,
          source: await countRows(source, 'public', table, true),
          target: await countRows(target, 'public', table, false),
          skipped: skippedByTable.get(table) ?? 0,
        };
        counts.push(row);
        console.log(formatRefreshCount(row));
      }
      const mismatch = refreshCountError(counts);
      if (mismatch) throw new Error(mismatch);
      await restoreForeignKeys(target, detached);
      restored = detached.length;
    }),
  );

  if (restored > 0) {
    console.log(`External foreign keys restored: ${restored}`);
  }
}

function configureNeon(): void {
  const Socket = globalThis.WebSocket;
  if (!Socket) {
    throw new Error(
      'This script needs the Node.js WebSocket global to reach Neon',
    );
  }
  neonConfig.webSocketConstructor = Socket;
}

function createPool(
  connectionString: string,
  secrets: readonly string[],
  applicationName: string,
): Pool {
  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 20_000,
    application_name: applicationName,
  });
  pool.on('error', (error: Error) => {
    console.error(redact(error.message, secrets));
  });
  return pool;
}

async function withClients<T>(
  sourceUrl: string,
  targetUrl: string,
  fn: (source: PoolClient, target: PoolClient) => Promise<T>,
): Promise<T> {
  configureNeon();
  const secrets = [sourceUrl, targetUrl];
  const sourcePool = createPool(
    sourceUrl,
    secrets,
    'cicero-refresh-dev-source',
  );
  const targetPool = createPool(
    targetUrl,
    secrets,
    'cicero-refresh-dev-target',
  );
  let source: PoolClient | undefined;
  let target: PoolClient | undefined;
  try {
    source = await sourcePool.connect();
    target = await targetPool.connect();
    return await fn(source, target);
  } catch (error) {
    throw new Error(
      redact(error instanceof Error ? error.message : String(error), secrets),
    );
  } finally {
    source?.release();
    target?.release();
    await sourcePool.end().catch(() => undefined);
    await targetPool.end().catch(() => undefined);
  }
}

async function refreshDatabases(
  sourceUrl: string,
  targetUrl: string,
): Promise<void> {
  await withClients(sourceUrl, targetUrl, async (source, target) => {
    await baselineMigrations(source, target);
    try {
      await copyReferenceData(source, target);
    } catch (error) {
      console.error(
        'Reference-table copy rolled back; the dev reference tables are unchanged.',
      );
      throw error;
    }
  });
}

export async function runCli(
  argv: string[],
  env: { SOURCE_DATABASE_URL?: string; DEV_DATABASE_URL?: string },
  connect: (
    sourceUrl: string,
    targetUrl: string,
  ) => Promise<void> = refreshDatabases,
): Promise<number> {
  const secrets = [env.SOURCE_DATABASE_URL ?? '', env.DEV_DATABASE_URL ?? ''];
  try {
    if (argv.includes('--help') || argv.includes('-h')) {
      console.log(USAGE);
      return 0;
    }
    const args = parseArgs(argv);
    const decision = evaluateRefreshGuards({
      sourceUrl: env.SOURCE_DATABASE_URL,
      targetUrl: env.DEV_DATABASE_URL,
      explicitTargetHost: args.explicitTargetHost,
      yes: args.yes,
    });
    if (decision.targetHost) {
      console.log(`Target host: ${decision.targetHost}`);
    }
    if (!decision.ok) {
      console.error(decision.reason);
      return 1;
    }
    await connect(
      env.SOURCE_DATABASE_URL!.trim(),
      env.DEV_DATABASE_URL!.trim(),
    );
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(redact(message, secrets));
    return 1;
  }
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const entryPath = realpathSync(entry);
    const selfPath = realpathSync(fileURLToPath(import.meta.url));
    return entryPath === selfPath;
  } catch {
    return pathToFileURL(entry).href === import.meta.url;
  }
}

if (isDirectRun()) {
  runCli(process.argv.slice(2), {
    SOURCE_DATABASE_URL: process.env.SOURCE_DATABASE_URL,
    DEV_DATABASE_URL: process.env.DEV_DATABASE_URL,
  })
    .then((code) => {
      process.exit(code);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        redact(message, [
          process.env.SOURCE_DATABASE_URL ?? '',
          process.env.DEV_DATABASE_URL ?? '',
        ]),
      );
      process.exit(1);
    });
}
