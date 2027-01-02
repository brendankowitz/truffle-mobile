// Deals the browser tests of one project into parts that take about as long as each other, and writes the list of one part:
//   node .github/shard.mjs <project> <part> <parts> <list>
// then `playwright test --test-list=<list>`. Playwright's own --shard counts tests and cuts them in the order of the files, which
// puts the slow ones together: one machine of five did three times the work of another, and ran into its limit.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

// Seconds that one test of a file takes, on average, on the machines of GitHub. Only for balance: a file that is not here
// counts as OTHER, and no number here can lose a test or run one twice. A name could, and is checked at the end.
const SECONDS = {
  'alive.spec.ts': 3, 'animals.spec.ts': 4, 'basket.spec.ts': 17, 'companions.spec.ts': 14, 'daily.spec.ts': 3, 'flown.spec.ts': 23,
  'hunt.spec.ts': 14, 'installed.spec.ts': 10, 'island.spec.ts': 15, 'keys.spec.ts': 8, 'layout.spec.ts': 6, 'life.spec.ts': 22,
  'offline.spec.ts': 12, 'page.spec.ts': 12, 'pictures.spec.ts': 15, 'reload.spec.ts': 22, 'rope.spec.ts': 3, 'run.spec.ts': 25,
  'settings.spec.ts': 23, 'slips.spec.ts': 8, 'sound.spec.ts': 13, 'south.spec.ts': 10, 'trial.spec.ts': 7,
};
const OTHER = 12;
// A test that takes far longer than the others of its file, by a part of its name.
const LONG = { 'one run from the gate to the end': 170 };
// A file that builds the game anew for each worker that gets any of its tests is dealt whole, with the seconds of one build.
const WHOLE = { 'rope.spec.ts': 60 };

const [project, part, parts, list] = process.argv.slice(2), n = Number(parts), k = Number(part);
if (!project || !list || !Number.isInteger(n) || !Number.isInteger(k) || k < 1 || k > n) throw new Error('Use: shard.mjs <project> <part> <parts> <list>');

const playwright = (...more) => execFileSync('npx', ['playwright', 'test', '--list', `--project=${project}`, ...more], { encoding: 'utf8', maxBuffer: 1 << 26 });
const listed = playwright();
const tests = [], total = Number(/^Total: (\d+) tests? in /m.exec(listed)?.[1]);
for (const line of listed.split('\n')) {
  const found = /^\s+(\[[^\]]+\]) › ([^:]+):\d+:\d+ › (.*)$/.exec(line);
  if (found) tests.push({ file: found[2], name: `${found[1]} › ${found[2]} › ${found[3]}`, seconds: Object.entries(LONG).find(([some]) => found[3].includes(some))?.[1] ?? SECONDS[found[2]] ?? OTHER });
}
if (tests.length === 0 || tests.length !== total) throw new Error(`Read ${tests.length} tests where Playwright lists ${total}`);

// What is dealt: a test, or all of a file that stays together.
const units = new Map();
for (const { file, name, seconds } of tests) {
  const key = file in WHOLE ? file : name, unit = units.get(key) ?? { key, seconds: WHOLE[file] ?? 0, names: [] };
  unit.seconds += seconds;
  unit.names.push(name);
  units.set(key, unit);
}

// The longest first, each to the part with the least so far. The same on every machine, as all of it comes from the commit.
const dealt = Array.from({ length: n }, () => ({ seconds: 0, names: [] }));
for (const { names, seconds } of [...units.values()].sort((a, b) => b.seconds - a.seconds || (a.key < b.key ? -1 : 1))) {
  const least = dealt.reduce((a, b) => (b.seconds < a.seconds ? b : a));
  least.seconds += seconds;
  least.names.push(...names);
}
writeFileSync(list, `${dealt[k - 1].names.join('\n')}\n`);
// Playwright says nothing of a name in the list that matches no test, as it may with an awkward title, and that test would run nowhere.
const found = Number(/^Total: (\d+) tests? in /m.exec(playwright(`--test-list=${list}`))?.[1]);
if (found !== dealt[k - 1].names.length) throw new Error(`The list of part ${k} names ${dealt[k - 1].names.length} tests, and Playwright finds ${found} of them`);
console.log(`Part ${k} of ${n}: ${dealt[k - 1].names.length} of ${total} tests, about ${Math.round(dealt[k - 1].seconds / 60)} minutes of tests for its workers to share`);
