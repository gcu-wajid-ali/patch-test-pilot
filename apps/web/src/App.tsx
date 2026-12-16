import { useEffect, useState, type FormEvent } from 'react';
import type { FixtureItem, PatchProposal } from './types';

const apiBase = import.meta.env.VITE_API_URL ?? '/api';

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBase}${path}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
}

async function postJson<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Request failed');
  }
  return data as T;
}

function DiffView({ diff }: { diff: string }) {
  if (!diff.trim()) return <p className="empty">No diff.</p>;
  return (
    <pre className="diff">
      {diff.split('\n').map((line, index) => {
        let className = '';
        if (line.startsWith('+') && !line.startsWith('+++')) className = 'add';
        if (line.startsWith('-') && !line.startsWith('---')) className = 'del';
        if (line.startsWith('@@')) className = 'hunk';
        return (
          <span key={`${index}-${line.slice(0, 12)}`} className={className}>
            {line || ' '}
            {'\n'}
          </span>
        );
      })}
    </pre>
  );
}

export function App() {
  const [failureLog, setFailureLog] = useState('');
  const [source, setSource] = useState('');
  const [fileName, setFileName] = useState('source.ts');
  const [fixtures, setFixtures] = useState<FixtureItem[]>([]);
  const [proposal, setProposal] = useState<PatchProposal | null>(null);
  const [groqConfigured, setGroqConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const health = await getJson<{ groqConfigured: boolean }>('/health');
        setGroqConfigured(health.groqConfigured);
        const list = await getJson<{ items: FixtureItem[] }>('/v1/fixtures');
        setFixtures(list.items);
        const first = list.items[0];
        if (first) {
          setFailureLog(first.failureLog);
          setSource(first.source);
          setFileName(`${first.id}.ts`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const next = await postJson<PatchProposal>('/v1/patches', { failureLog, source, fileName });
      setProposal(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onVerify() {
    if (!proposal?.id) return;
    setBusy(true);
    setError(null);
    try {
      const next = await postJson<PatchProposal>(`/v1/patches/${proposal.id}/verify`);
      setProposal(next);
      if (next.verification?.patchedSource != null) {
        setSource(next.verification.patchedSource);
      }
      if (next.verification) {
        const label = fileName || next.fileName || 'source.ts';
        const header = next.verification.passed
          ? `PASS ${label}`
          : `FAIL ${label} (after patch)`;
        setFailureLog(`${header}\n\n${next.verification.detail}`.trim());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="title-bar" aria-hidden="true">
        <div className="traffic">
          <span />
          <span />
          <span />
        </div>
        <span className="title-bar-meta">patch-test-pilot — workspace</span>
        <span className={`title-bar-badge ${groqConfigured ? 'live' : 'offline'}`}>
          {groqConfigured ? 'groq' : 'offline'}
        </span>
      </div>

      <div className="page">
        <header className="hero">
          <div className="brand-lockup">
            <p className="brand">Patch Test Pilot</p>
            <span className="brand-tag">unified diff · sandbox verify</span>
          </div>
          <h1>Failing test in. Minimal patch out.</h1>
          <p className="lede">
            Paste a Vitest or Jest failure and the source under test. Groq proposes a tight patch —
            then apply it in a temp sandbox and re-run the check. Fixtures work offline for CI.
          </p>
          <p className={`hero-status ${groqConfigured ? 'ok' : ''}`}>
            {groqConfigured ? 'Groq ready' : 'Heuristic only — set GROQ_API_KEY'}
          </p>
        </header>

        <main className="layout">
          <section className="panel panel-input">
            <div className="panel-head">
              <h2>Input</h2>
              <span className="field-hint">{fileName || 'untitled'}</span>
            </div>
            <div className="panel-body">
              <form onSubmit={onSubmit} className="form">
                <div className="field-head">
                  <label htmlFor="failure">Failure log</label>
                  <span className="field-hint">stderr</span>
                </div>
                <textarea
                  id="failure"
                  className="editor-tall"
                  rows={8}
                  value={failureLog}
                  onChange={(event) => setFailureLog(event.target.value)}
                  spellCheck={false}
                />
                <div className="field-head">
                  <label htmlFor="source">Source</label>
                  <span className="field-hint">buffer</span>
                </div>
                <textarea
                  id="source"
                  className="editor-tall"
                  rows={8}
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                  spellCheck={false}
                />
                <div className="field-head">
                  <label htmlFor="fileName">File name</label>
                </div>
                <input
                  id="fileName"
                  value={fileName}
                  onChange={(event) => setFileName(event.target.value)}
                  spellCheck={false}
                />
                <div className="chips">
                  {fixtures.map((fixture) => (
                    <button
                      key={fixture.id}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setFailureLog(fixture.failureLog);
                        setSource(fixture.source);
                        setFileName(`${fixture.id}.ts`);
                      }}
                    >
                      {fixture.id}
                    </button>
                  ))}
                </div>
                <div className="actions">
                  <button type="submit" disabled={busy}>
                    {busy ? 'Proposing…' : 'Propose patch'}
                  </button>
                </div>
              </form>
              {error ? <p className="error">{error}</p> : null}
            </div>
          </section>

          <section className="panel panel-proposal">
            <div className="panel-head">
              <h2>Proposal</h2>
              <span className={`status status-${proposal?.status ?? 'idle'}`}>
                {proposal ? proposal.status : 'idle'}
              </span>
            </div>
            <div className="panel-body">
              {!proposal ? (
                <p className="empty">Load a fixture or paste a failure to see a diff.</p>
              ) : (
                <>
                  <p className="meta">
                    {proposal.durationMs} ms · planner: {proposal.planner} · provider:{' '}
                    {proposal.provider}
                  </p>
                  <p className="explanation">{proposal.explanation}</p>
                  <h3>Diff</h3>
                  <DiffView diff={proposal.diff} />
                  {proposal.status === 'ok' && proposal.diff.trim() ? (
                    <div className="verify-row">
                      <button
                        type="button"
                        className="secondary"
                        onClick={onVerify}
                        disabled={busy}
                      >
                        {busy ? 'Verifying…' : 'Apply & re-run'}
                      </button>
                      {proposal.verification ? (
                        <span
                          className={`verify-badge ${proposal.verification.passed ? 'ok' : 'fail'}`}
                        >
                          {proposal.verification.passed ? 'Sandbox PASS' : 'Sandbox FAIL'} ·{' '}
                          {proposal.verification.durationMs} ms
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  {proposal.verification?.detail ? (
                    <pre className="verify-detail">{proposal.verification.detail}</pre>
                  ) : null}
                  <h3>Trace</h3>
                  <ol className="steps">
                    {proposal.steps.map((step) => (
                      <li key={step.id} className={step.ok ? undefined : 'bad'}>
                        <div className="step-top">
                          <strong>{step.label}</strong>
                          <span>{step.durationMs} ms</span>
                        </div>
                        {step.detail ? <p>{step.detail}</p> : null}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}