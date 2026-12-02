import fs from 'node:fs';

const COMBINE_TABLES = [
  'player_averages',
  'player_stats',
  'cicero_scores',
  'players',
  'teams',
];

const tablePattern = COMBINE_TABLES.join('|');
const dropTable = new RegExp(
  `\\bDROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?(?:(?:"public"|public)\\s*\\.\\s*)?("(?:${tablePattern})"|${tablePattern})(?![A-Za-z0-9_])`,
  'gi',
);

function addedSqlLines(diff) {
  const lines = [];
  let file = null;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = null;
      continue;
    }
    if (line.startsWith('+++ ')) {
      const path = line.slice(4);
      file = path.startsWith('b/') ? path.slice(2) : path;
      continue;
    }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    if (!file || !file.endsWith('.sql')) continue;
    lines.push({ file, text: line.slice(1) });
  }
  return lines;
}

function findCombineDrops(diff) {
  const hits = [];
  for (const { file, text } of addedSqlLines(diff)) {
    dropTable.lastIndex = 0;
    for (const match of text.matchAll(dropTable)) {
      hits.push({
        file,
        table: match[1].replaceAll('"', ''),
        statement: text.trim(),
      });
    }
  }
  return hits;
}

const diff = fs.readFileSync(0, 'utf8');
const hits = findCombineDrops(diff);
if (hits.length === 0) {
  console.log('No Combine DROP TABLE in the diff.');
  process.exit(0);
}

console.error(
  'This pull request adds DROP TABLE for a Combine-owned table.',
);
console.error(
  'players, teams, player_stats, player_averages, and cicero_scores are owned by Combine. Remove those statements.',
);
console.error(
  'Run `npm run generate` and commit the Courtside migration only.',
);
for (const hit of hits) {
  console.error(`${hit.file}: DROP TABLE ${hit.table}`);
  console.error(`  ${hit.statement}`);
}
process.exit(1);
