import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface FixtureCase {
  id: string;
  source: string;
  failureLog: string;
  expectedDiff: string;
  explanation: string;
  fingerprint: string;
  checkPath?: string;
  root: string;
}

function fixturesRoot(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, '../../../fixtures'),
    join(here, '../../../../fixtures'),
    join(process.cwd(), 'fixtures'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('fixtures/ directory not found');
}

export function fingerprintLog(failureLog: string): string {
  const normalized = failureLog.replace(/\s+/g, ' ').trim().toLowerCase();
  return createHash('sha1').update(normalized).digest('hex');
}

export function loadFixture(id: string): FixtureCase {
  const root = join(fixturesRoot(), id);
  const failureLog = readFileSync(join(root, 'failure.log'), 'utf8');
  const source = readFileSync(join(root, 'source.ts'), 'utf8');
  const expectedDiff = readFileSync(join(root, 'expected.diff'), 'utf8');
  const explanation = readFileSync(join(root, 'explanation.md'), 'utf8').trim();
  const checkPath = join(root, 'check.ts');
  return {
    id,
    source,
    failureLog,
    expectedDiff,
    explanation,
    fingerprint: fingerprintLog(failureLog),
    checkPath: existsSync(checkPath) ? checkPath : undefined,
    root,
  };
}

export function listFixtures(): FixtureCase[] {
  const root = fixturesRoot();
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => loadFixture(entry.name));
}

export function matchFixture(failureLog: string, source: string): FixtureCase | undefined {
  const fp = fingerprintLog(failureLog);
  return listFixtures().find(
    (fixture) =>
      fixture.fingerprint === fp ||
      (fixture.failureLog.trim() === failureLog.trim() && fixture.source.trim() === source.trim()),
  );
}
