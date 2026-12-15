import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proposePatch, loadFixture } from '../packages/pilot/dist/index.js';
import { gradeProposal, summariseGrades } from '../packages/graders/dist/index.js';
import { verifyPatchInSandbox } from '../packages/verify/dist/index.js';

process.env.PATCH_PILOT_PLANNER ??= 'heuristic';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tasks = JSON.parse(readFileSync(join(root, 'eval/golden/tasks.json'), 'utf8'));

const results = [];
for (const task of tasks) {
  const fixture = loadFixture(task.fixture);
  const proposal = await proposePatch({
    failureLog: fixture.failureLog,
    source: fixture.source,
    fileName: `${task.fixture}.ts`,
    planner: 'heuristic',
  });
  const grade = gradeProposal(task, proposal, fixture.expectedDiff);
  if (!task.expectRefusal && fixture.checkPath && proposal.diff.trim()) {
    const verification = await verifyPatchInSandbox({
      source: fixture.source,
      diff: proposal.diff,
      checkPath: fixture.checkPath,
    });
    grade.checks.push({
      name: 'sandbox',
      passed: verification.passed,
      detail: verification.detail.split('\n')[0] ?? verification.detail,
    });
    grade.passed = grade.checks.every((check) => check.passed);
    grade.score = grade.checks.filter((c) => c.passed).length / grade.checks.length;
  }
  results.push(grade);
  console.log(`${grade.passed ? 'PASS' : 'FAIL'}  ${task.id}  score=${grade.score.toFixed(2)}`);
  for (const check of grade.checks) {
    console.log(`      - ${check.name}: ${check.passed ? 'ok' : 'no'} (${check.detail.split('\n')[0]})`);
  }
}

const summary = summariseGrades(results);
console.log('');
console.log(`Eval summary: ${summary.passed}/${summary.total} passed · score=${summary.score.toFixed(2)}`);
if (summary.failed > 0) process.exitCode = 1;
