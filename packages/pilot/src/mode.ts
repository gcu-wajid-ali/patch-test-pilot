import type { PlannerMode } from '@patch-test-pilot/shared';

export type PlannerSetting = 'auto' | PlannerMode;

export function getPlannerSetting(): PlannerSetting {
  const raw = (process.env.PATCH_PILOT_PLANNER ?? 'auto').trim().toLowerCase();
  if (raw === 'llm' || raw === 'heuristic' || raw === 'auto') return raw;
  return 'auto';
}

export function hasGroqKey(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export function resolvePlannerMode(preferred?: PlannerSetting): {
  mode: PlannerMode;
  reason: string;
} {
  const setting = preferred ?? getPlannerSetting();
  if (setting === 'heuristic') return { mode: 'heuristic', reason: 'PATCH_PILOT_PLANNER=heuristic' };
  if (setting === 'llm') {
    if (!hasGroqKey()) {
      throw new Error('PATCH_PILOT_PLANNER=llm requires GROQ_API_KEY. Get a free key at https://console.groq.com/keys');
    }
    return { mode: 'llm', reason: 'PATCH_PILOT_PLANNER=llm (Groq)' };
  }
  if (hasGroqKey()) return { mode: 'llm', reason: 'GROQ_API_KEY present (auto)' };
  return { mode: 'heuristic', reason: 'No GROQ_API_KEY — heuristic fallback' };
}
