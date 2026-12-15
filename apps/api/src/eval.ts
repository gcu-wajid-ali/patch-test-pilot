import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gradeProposal, summariseGrades } from '@patch-test-pilot/graders';
import { loadFixture, proposePatch } from '@patch-test-pilot/pilot';
import type { EvalSummary, GoldenTask } from '@patch-test-pilot/shared';
import { verifyPatchInSandbox } from '@patch-test-pilot/verify';

export function loadGoldenTasks(): GoldenTask[] {
  const root = join(dirname(fileURLToPath(import.meta.url)), '../../../eval/golden/tasks.json');
  return JSON.parse(readFileSync(root, 'utf8')) as GoldenTask[];
}

export async function runGoldenEval(): Promise<EvalSummary> {
  const tasks = loadGoldenTasks();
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
  }
  return summariseGrades(results);
}
