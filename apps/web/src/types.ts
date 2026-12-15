export interface TraceStep {
  id: string;
  kind: string;
  label: string;
  detail?: string;
  durationMs: number;
  ok: boolean;
}

export interface PatchProposal {
  id: string;
  status: 'ok' | 'error' | 'refused';
  planner: 'heuristic' | 'llm';
  provider: 'groq' | 'heuristic';
  parsed: { assertion?: string; expected?: string; received?: string };
  diff: string;
  explanation: string;
  steps: TraceStep[];
  durationMs: number;
}

export interface FixtureItem {
  id: string;
  failureLog: string;
  source: string;
  explanation: string;
}

export interface EvalSummary {
  total: number;
  passed: number;
  failed: number;
  score: number;
  results: Array<{ taskId: string; passed: boolean; score: number }>;
}
