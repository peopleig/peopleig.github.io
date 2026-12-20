import { writeFile } from 'node:fs/promises';

const [output, mode] = process.argv.slice(2);
const publicOnly = mode === '--public';
const sourceAccounts = [
  { owner: 'peopleig', path: publicOnly ? '/users/peopleig/repos' : '/user/repos?affiliation=owner', secret: 'PEOPLEIG_LANGUAGE_TOKEN' },
  { owner: 'tokio-drift', path: '/orgs/tokio-drift/repos?type=all', secret: 'TOKIO_DRIFT_LANGUAGE_TOKEN' },
];

async function readGitHub(url, token, operation) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2026-03-10',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    redirect: 'error',
    signal: AbortSignal.timeout(20_000),
  }).catch(() => { throw new Error(`${operation}: could not reach GitHub.`); });

  if (!response.ok) throw new Error(`${operation}: GitHub returned HTTP ${response.status}.`);
  return response.json().catch(() => { throw new Error(`${operation}: GitHub returned invalid JSON.`); });
}

async function listRepositories({ owner, path }, token) {
  const url = new URL(path, 'https://api.github.com');
  url.searchParams.set('per_page', '100');
  const repositories = [];

  for (let page = 1; ; page++) {
    url.searchParams.set('page', String(page));
    const results = await readGitHub(url, token, `Listing ${owner} repositories`);
    if (!Array.isArray(results)) throw new Error(`Unexpected repository list for ${owner}.`);
    repositories.push(...results.filter((repo) => repo.owner?.login.toLowerCase() === owner));
    if (results.length < 100) break;
  }

  if (!repositories.length) throw new Error(`No repositories were visible for ${owner}.`);
  return repositories;
}

async function collect() {
  const sources = sourceAccounts.map((source) => {
    const token = publicOnly ? undefined : process.env[source.secret];
    if (!publicOnly && !token) throw new Error(`Set the ${source.secret} Actions secret before running the sync.`);
    return { ...source, token };
  });

  const totals = new Map();
  const counted = new Set();
  let sawPrivate = false;

  for (const source of sources) {
    const repositories = await listRepositories(source, source.token);
    for (const repo of repositories) {
      sawPrivate ||= repo.private === true;
      if (repo.fork || counted.has(repo.id)) continue;
      const url = new URL(`/repos/${source.owner}/${encodeURIComponent(repo.name)}/languages`, 'https://api.github.com');
      const languages = await readGitHub(url, source.token, `Reading ${source.owner} language data`);
      if (!languages || typeof languages !== 'object' || Array.isArray(languages)) {
        throw new Error('GitHub returned unexpected language data.');
      }

      for (const [name, bytes] of Object.entries(languages)) {
        if (!Number.isSafeInteger(bytes) || bytes < 0) throw new Error('GitHub returned an invalid byte count.');
        totals.set(name, (totals.get(name) ?? 0) + bytes);
      }
      counted.add(repo.id);
    }
  }

  if (!publicOnly && !sawPrivate) throw new Error('No private repositories were visible. Check the tokens and organization approval.');

  const totalBytes = [...totals.values()].reduce((sum, bytes) => sum + bytes, 0);
  if (!totalBytes) throw new Error('GitHub returned no language bytes.');
  const largest = [...totals].sort(([nameA, a], [nameB, b]) => b - a || nameA.localeCompare(nameB));
  const groups = largest.filter(([, bytes]) => bytes / totalBytes >= .01).slice(0, 6);
  const other = totalBytes - groups.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (other) groups.push(['Other', other]);

  // Round cumulative shares so each segment fits and the full bar adds up to 100%.
  let cumulative = 0;
  let previous = 0;
  return groups.flatMap(([name, bytes]) => {
    cumulative += bytes;
    const rounded = Math.round(cumulative / totalBytes * 1000);
    const share = (rounded - previous) / 10;
    previous = rounded;
    return share > 0 ? [{ name, share }] : [];
  });
}

try {
  if (!output || (mode && !publicOnly)) throw new Error('Usage: node scripts/sync-language-stats.mjs OUTPUT [--public]');
  const languages = await collect();
  await writeFile(output, `${JSON.stringify(languages, null, 2)}\n`);
  console.log('Wrote aggregate language shares.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
