// Deals the browser tests of one project into parts that take about as long as each other, and writes the list of one part:
//   node .github/shard.mjs <project> <part> <parts> <list>
// then `playwright test --test-list=<list>`. Playwright's own --shard counts tests and cuts them in the order of the files, which
// puts the slow ones together: one machine of five did three times the work of another, and ran into its limit.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

// Seconds that one test of a file takes, on average, on the machines of GitHub. Only for balance: a file that is not here
// counts as OTHER, and no number here can lose a test or run one twice.
const SECONDS = {
  'alive.spec.ts': 3, 'animals.spec.ts': 4, 'basket.spec.ts': 17, 'companions.spec.ts': 14, 'daily.spec.ts': 3, 'flown.spec.ts': 23,
  'hunt.spec.ts': 14, 'installed.spec.ts': 10, 'island.spec.ts': 15, 'keys.spec.ts': 8, 'layout.spec.ts': 6, 'life.spec.ts': 22,
  'offline.spec.ts': 12, 'page.spec.ts': 12, 'pictures.spec.ts': 15, 'reload.spec.ts': 22, 'rope.spec.ts': 3, 'run.spec.ts': 25,
  'settings.spec.ts': 23, 'slips.spec.ts': 8, 'sound.spec.ts': 13, 'south.spec.ts': 10, 'trial.spec.ts': 7,
};
const OTHER = 12;
// A test that takes far longer than the others of its file, by a part of its name.
const LONG = { 'one run from the gate to the end': 170 };

const [project, part, parts, list] = process.argv.slice(2), n = Number(parts), k = Number(part);
if (!project || !list || !Number.isInteger(n) || !Number.isInteger(k) || k < 1 || k > n) throw new Error('Use: shard.mjs <project> <part> <parts> <list>');

const listed = execFileSync('npx', ['playwright', 'test', '--list', `--project=${project}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
const tests = [], total = Number(/^Total: (\d+) tests? in /m.exec(listed)?.[1]);
for (const line of listed.split('\n')) {
  const found = /^\s+(\[[^\]]+\]) › ([^:]+):\d+:\d+ › (.*)$/.exec(line);
  if (found) tests.push({ name: `${found[1]} › ${found[2]} › ${found[3]}`, seconds: Object.entries(LONG).find(([some]) => found[3].includes(some))?.[1] ?? SECONDS[found[2]] ?? OTHER });
}
if (tests.length === 0 || tests.length !== total) throw new Error(`Read ${tests.length} tests where Playwright lists ${total}`);

// The longest first, each to the part with the least so far. The same on every machine, as all of it comes from the commit.
const dealt = Array.from({ length: n }, () => ({ seconds: 0, names: [] }));
for (const { name, seconds } of tests.sort((a, b) => b.seconds - a.seconds || (a.name < b.name ? -1 : 1))) {
  const least = dealt.reduce((a, b) => (b.seconds < a.seconds ? b : a));
  least.seconds += seconds;
  least.names.push(name);
}
writeFileSync(list, `${dealt[k - 1].names.join('\n')}\n`);
console.log(`Part ${k} of ${n}: ${dealt[k - 1].names.length} of ${total} tests, about ${Math.round(dealt[k - 1].seconds / 60)} minutes of tests for its workers to share`);
