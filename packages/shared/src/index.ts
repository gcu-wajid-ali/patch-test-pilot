export type TraceKind =
  | 'parse'
  | 'plan'
  | 'llm'
  | 'heuristic'
  | 'answer'
  | 'verify'
  | 'refuse'
  | 'error';
export type PlannerMode = 'heuristic' | 'llm';
export type Provider = 'groq' | 'heuristic';

export interface VerifyResult {
  passed: boolean;
  applied: boolean;
  detail: string;
  durationMs: number;
  patchedSource?: string;
  exitCode?: number;
}

export interface TraceStep {
  id: string;
  kind: TraceKind;
  label: string;
  detail?: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  ok: boolean;
}

export interface ParsedFailure {
  assertion?: string;
  expected?: string;
  received?: string;
  testName?: string;
}

export interface PatchProposal {
  id: string;
  status: 'ok' | 'error' | 'refused';
  planner: PlannerMode;
  provider: Provider;
  parsed: ParsedFailure;
  diff: string;
  explanation: string;
  steps: TraceStep[];
  failureLog: string;
  source: string;
  fileName: string;
  createdAt: string;
  durationMs: number;
  verification?: VerifyResult;
  fixtureId?: string;
}

export interface GoldenTask {
  id: string;
  fixture: string;
  expectRefusal?: boolean;
}

export interface GradeResult {
  taskId: string;
  passed: boolean;
  score: number;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
}

export interface EvalSummary {
  total: number;
  passed: number;
  failed: number;
  score: number;
  results: GradeResult[];
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function normalizeDiff(diff: string): string {
  return diff.replace(/\r\n/g, '\n').trim() + '\n';
}
