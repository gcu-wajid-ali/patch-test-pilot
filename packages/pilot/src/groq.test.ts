import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseProposalJson } from './groq.js';

test('parseProposalJson accepts model JSON', () => {
  const parsed = parseProposalJson(
    '{"diff":"--- a/x\\n+++ b/x\\n","explanation":"fix off-by-one","confidence":0.9}',
  );
  assert.ok(parsed);
  assert.match(parsed!.diff, /--- a\/x/);
});
