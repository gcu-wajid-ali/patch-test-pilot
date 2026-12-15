import { looksLikeTestFailure, parseFailureLog } from '@patch-test-pilot/parse';
import {
  createId,
  normalizeDiff,
  type PatchProposal,
  type PlannerMode,
  type TraceStep,
} from '@patch-test-pilot/shared';
import { matchFixture } from './fixtures.js';
import { proposeWithGroq } from './groq.js';
import { resolvePlannerMode, type PlannerSetting } from './mode.js';

function step(
  kind: TraceStep['kind'],
  label: string,
  started: number,
  extra: Partial<TraceStep> = {},
): TraceStep {
  const ended = Date.now();
  return {
    id: createId('step'),
    kind,
    label,
    startedAt: new Date(started).toISOString(),
    endedAt: new Date(ended).toISOString(),
    durationMs: ended - started,
    ok: extra.ok ?? true,
    ...extra,
  };
}

export interface ProposePatchOptions {
  failureLog: string;
  source: string;
  fileName?: string;
  planner?: PlannerSetting;
}

export async function proposePatch(options: ProposePatchOptions): Promise<PatchProposal> {
  const startedAt = Date.now();
  const id = createId('patch');
  const fileName = options.fileName?.trim() || 'source.ts';
  const steps: TraceStep[] = [];
  let planner: PlannerMode = 'heuristic';

  const parseStarted = Date.now();
  const parsed = parseFailureLog(options.failureLog);
  steps.push(
    step('parse', 'Parse failure log', parseStarted, {
      detail: JSON.stringify(parsed),
    }),
  );

  if (!options.failureLog.trim() || !options.source.trim()) {
    const explanation = 'failureLog and source are required.';
    steps.push(step('refuse', 'Refuse empty input', Date.now(), { detail: explanation }));
    return {
      id,
      status: 'refused',
      planner,
      provider: 'heuristic',
      parsed,
      diff: '',
      explanation,
      steps,
      failureLog: options.failureLog,
      source: options.source,
      fileName,
      createdAt: new Date(startedAt).toISOString(),
      durationMs: Date.now() - startedAt,
    };
  }

  if (!looksLikeTestFailure(options.failureLog)) {
    const explanation =
      'This input does not look like a unit-test failure, so no patch is proposed.';
    steps.push(step('refuse', 'Refuse non-failure input', Date.now(), { detail: explanation }));
    return {
      id,
      status: 'refused',
      planner,
      provider: 'heuristic',
      parsed,
      diff: '',
      explanation,
      steps,
      failureLog: options.failureLog,
      source: options.source,
      fileName,
      createdAt: new Date(startedAt).toISOString(),
      durationMs: Date.now() - startedAt,
    };
  }

  try {
    const resolved = resolvePlannerMode(options.planner);
    planner = resolved.mode;
    steps.push(
      step('plan', 'Select planner', Date.now(), {
        detail: resolved.reason,
      }),
    );

    if (planner === 'heuristic') {
      const fixture = matchFixture(options.failureLog, options.source);
      const hStarted = Date.now();
      if (!fixture) {
        const explanation =
          'No matching fixture for heuristic mode. Set GROQ_API_KEY for live Groq proposals.';
        steps.push(
          step('heuristic', 'Heuristic miss', hStarted, { detail: explanation, ok: false }),
        );
        return {
          id,
          status: 'error',
          planner,
          provider: 'heuristic',
          parsed,
          diff: '',
          explanation,
          steps,
          failureLog: options.failureLog,
          source: options.source,
          fileName,
          createdAt: new Date(startedAt).toISOString(),
          durationMs: Date.now() - startedAt,
        };
      }
      const diff = normalizeDiff(fixture.expectedDiff);
      steps.push(
        step('heuristic', `Fixture ${fixture.id}`, hStarted, {
          detail: fixture.explanation,
        }),
      );
      steps.push(step('answer', 'Return fixture diff', Date.now(), { detail: diff.slice(0, 240) }));
      return {
        id,
        status: fixture.expectedDiff.trim() ? 'ok' : 'refused',
        planner,
        provider: 'heuristic',
        parsed,
        diff: fixture.expectedDiff.trim() ? diff : '',
        explanation: fixture.explanation,
        steps,
        failureLog: options.failureLog,
        source: options.source,
        fileName,
        createdAt: new Date(startedAt).toISOString(),
        durationMs: Date.now() - startedAt,
        fixtureId: fixture.id,
      };
    }

    const llmStarted = Date.now();
    try {
      const proposal = await proposeWithGroq({
        failureLog: options.failureLog,
        source: options.source,
        fileName,
      });
      const diff = normalizeDiff(proposal.diff);
      steps.push(
        step('llm', 'Groq proposal', llmStarted, {
          detail: proposal.explanation,
        }),
      );
      steps.push(step('answer', 'Return Groq diff', Date.now(), { detail: diff.slice(0, 240) }));
      const matched = matchFixture(options.failureLog, options.source);
      return {
        id,
        status: 'ok',
        planner,
        provider: 'groq',
        parsed,
        diff,
        explanation: proposal.explanation,
        steps,
        failureLog: options.failureLog,
        source: options.source,
        fileName,
        createdAt: new Date(startedAt).toISOString(),
        durationMs: Date.now() - startedAt,
        fixtureId: matched?.id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const fixture = matchFixture(options.failureLog, options.source);
      if (fixture) {
        const diff = normalizeDiff(fixture.expectedDiff);
        steps.push(
          step('llm', 'Groq failed — fixture fallback', llmStarted, {
            detail: message,
            ok: false,
          }),
        );
        steps.push(
          step('heuristic', `Fixture ${fixture.id}`, Date.now(), {
            detail: fixture.explanation,
          }),
        );
        return {
          id,
          status: fixture.expectedDiff.trim() ? 'ok' : 'refused',
          planner: 'heuristic',
          provider: 'heuristic',
          parsed,
          diff: fixture.expectedDiff.trim() ? diff : '',
          explanation: fixture.explanation,
          steps,
          failureLog: options.failureLog,
          source: options.source,
          fileName,
          createdAt: new Date(startedAt).toISOString(),
          durationMs: Date.now() - startedAt,
          fixtureId: fixture.id,
        };
      }
      steps.push(step('error', 'Groq failed', llmStarted, { detail: message, ok: false }));
      return {
        id,
        status: 'error',
        planner,
        provider: 'groq',
        parsed,
        diff: '',
        explanation: message,
        steps,
        failureLog: options.failureLog,
        source: options.source,
        fileName,
        createdAt: new Date(startedAt).toISOString(),
        durationMs: Date.now() - startedAt,
      };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.push(step('error', 'Pilot failed', Date.now(), { detail: message, ok: false }));
    return {
      id,
      status: 'error',
      planner,
      provider: 'heuristic',
      parsed,
      diff: '',
      explanation: message,
      steps,
      failureLog: options.failureLog,
      source: options.source,
      fileName,
      createdAt: new Date(startedAt).toISOString(),
      durationMs: Date.now() - startedAt,
    };
  }
}
