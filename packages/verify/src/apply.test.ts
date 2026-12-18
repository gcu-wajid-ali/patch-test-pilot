import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyUnifiedDiff } from './apply.js';

test('applies sum off-by-one diff', () => {
  const source = `export function sum(a: number, b: number): number {
  return a + b + 1;
}
`;
  const diff = `--- a/sum.ts
+++ b/sum.ts
@@ -1,3 +1,3 @@
 export function sum(a: number, b: number): number {
-  return a + b + 1;
+  return a + b;
 }
`;
  const patched = applyUnifiedDiff(source, diff);
  assert.match(patched, /return a \+ b;/);
  assert.doesNotMatch(patched, /\+ 1/);
});

test('applies bare @@ hunk from Groq-style diffs', () => {
  const source = `export function sum(a: number, b: number): number {
  return a + b + 1;
}
`;
  const diff = `--- a/sum-off-by-one.ts
+++ b/sum-off-by-one.ts
@@
 export function sum(a: number, b: number): number {
-  return a + b + 1;
+  return a + b;
 }
`;
  const patched = applyUnifiedDiff(source, diff);
  assert.match(patched, /return a \+ b;/);
  assert.doesNotMatch(patched, /\+ 1/);
});
