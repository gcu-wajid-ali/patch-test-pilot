import {
  normalizeDiff,
  type EvalSummary,
  type GoldenTask,
  type GradeResult,
  type PatchProposal,
} from '@patch-test-pilot/shared';

export function gradeProposal(
  task: GoldenTask,
  proposal: PatchProposal,
  expectedDiff: string,
): GradeResult {
  const checks: GradeResult['checks'] = [];

  if (task.expectRefusal) {
    checks.push({
      name: 'refusal',
      passed: proposal.status === 'refused',
      detail:
        proposal.status === 'refused'
          ? 'Refused as expected'
          : `Expected refusal, got ${proposal.status}`,
    });
    checks.push({
      name: 'empty-diff',
      passed: !proposal.diff.trim(),
      detail: proposal.diff.trim() ? 'Diff should be empty on refusal' : 'Diff empty',
    });
  } else {
    const expected = normalizeDiff(expectedDiff);
    const actual = normalizeDiff(proposal.diff);
    checks.push({
      name: 'diff-match',
      passed: actual === expected,
      detail:
        actual === expected
          ? 'Diff matched fixture'
          : `Diff mismatch\nEXPECTED:\n${expected}\nACTUAL:\n${actual}`,
    });
    checks.push({
      name: 'status-ok',
      passed: proposal.status === 'ok',
      detail: proposal.status === 'ok' ? 'Status ok' : `Status ${proposal.status}`,
    });
    checks.push({
      name: 'explanation',
      passed: proposal.explanation.trim().length > 0,
      detail: proposal.explanation.trim() ? 'Explanation present' : 'Missing explanation',
    });
  }

  const passed = checks.every((check) => check.passed);
  const score = checks.length === 0 ? 0 : checks.filter((c) => c.passed).length / checks.length;
  return { taskId: task.id, passed, score, checks };
}

export function summariseGrades(results: GradeResult[]): EvalSummary {
  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  const score = total === 0 ? 0 : results.reduce((sum, r) => sum + r.score, 0) / total;
  return { total, passed, failed: total - passed, score, results };
}
