import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { verifyPatchInSandbox } from './sandbox.js';

function fixtureDir(id: string): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, '../../../fixtures', id);
}

test('sandbox verify passes for sum-off-by-one', async () => {
  const root = fixtureDir('sum-off-by-one');
  assert.ok(existsSync(join(root, 'check.ts')));
  const source = readFileSync(join(root, 'source.ts'), 'utf8');
  const diff = readFileSync(join(root, 'expected.diff'), 'utf8');
  const result = await verifyPatchInSandbox({
    source,
    diff,
    checkPath: join(root, 'check.ts'),
  });
  assert.equal(result.applied, true);
  assert.equal(result.passed, true);
  assert.match(result.detail, /PASS/);
});

test('sandbox verify fails when diff is wrong', async () => {
  const root = fixtureDir('sum-off-by-one');
  const source = readFileSync(join(root, 'source.ts'), 'utf8');
  const badDiff = `--- a/sum.ts
+++ b/sum.ts
@@ -1,3 +1,3 @@
 export function sum(a: number, b: number): number {
-  return a + b + 1;
+  return a + b + 2;
 }
`;
  const result = await verifyPatchInSandbox({
    source,
    diff: badDiff,
    checkPath: join(root, 'check.ts'),
  });
  assert.equal(result.applied, true);
  assert.equal(result.passed, false);
});
