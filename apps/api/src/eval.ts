import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gradeProposal, summariseGrades } from '@patch-test-pilot/graders';
import { loadFixture, proposePatch } from '@patch-test-pilot/pilot';
import type { EvalSummary, GoldenTask } from '@patch-test-pilot/shared';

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
    results.push(gradeProposal(task, proposal, fixture.expectedDiff));
  }
  return summariseGrades(results);
}
