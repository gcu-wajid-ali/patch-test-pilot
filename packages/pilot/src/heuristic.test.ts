import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadFixture } from './fixtures.js';
import { proposePatch } from './runner.js';

test('heuristic returns sum fixture diff', async () => {
  const fixture = loadFixture('sum-off-by-one');
  const proposal = await proposePatch({
    failureLog: fixture.failureLog,
    source: fixture.source,
    fileName: 'sum.ts',
    planner: 'heuristic',
  });
  assert.equal(proposal.status, 'ok');
  assert.equal(proposal.provider, 'heuristic');
  assert.match(proposal.diff, /return a \+ b;/);
});
