import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PatchProposal } from '@patch-test-pilot/shared';
import { gradeProposal } from './index.js';

test('grades matching diff', () => {
  const proposal: PatchProposal = {
    id: 'p1',
    status: 'ok',
    planner: 'heuristic',
    provider: 'heuristic',
    parsed: {},
    diff: '--- a/x\n+++ b/x\n',
    explanation: 'fixed',
    steps: [],
    failureLog: 'x',
    source: 'y',
    fileName: 'x.ts',
    createdAt: new Date().toISOString(),
    durationMs: 1,
  };
  const grade = gradeProposal({ id: 't1', fixture: 'x' }, proposal, '--- a/x\n+++ b/x\n');
  assert.equal(grade.passed, true);
});
