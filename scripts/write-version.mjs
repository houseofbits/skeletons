import { writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(
  readFileSync('./package.json', 'utf8')
);

const buildInfo = {
  version,
  buildDate: new Date().toISOString(),
};

writeFileSync(
  './dist/version.json',
  JSON.stringify(buildInfo, null, 2)
);

console.log(`Built version: ${version}`);