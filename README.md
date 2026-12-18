# Patch Test Pilot

AI **test-fix** assistant: paste a Vitest/Jest failure + source, get a **unified diff**.

Uses the **Groq** free API (`openai/gpt-oss-20b`) when `GROQ_API_KEY` is set. Falls back to deterministic fixtures for CI / offline demos. Proposals stay suggest-only for your repo; **Apply & re-run** applies the diff in a temp sandbox and executes the fixture check.

**Stack:** TypeScript · React · Vite · Express · Groq · Zod · GitHub Actions

Distinct from [AskHWU](https://github.com/gcu-wajid-ali/RAG-Chatbot), [Agent Bench](https://github.com/gcu-wajid-ali/agent-bench), and [Voice AI](https://github.com/gcu-wajid-ali/voice-ai) (those use local Ollama).

Built as original portfolio work — **not affiliated with any employer**.

![Patch Test Pilot UI — propose a unified diff, then Apply & re-run in a sandbox](docs/ui-demo.png)

## How Apply & re-run works

Proposals are **suggest-only** — nothing is written to your working tree. **Apply & re-run** copies the source into a temp sandbox, applies the unified diff there, and executes the fixture check.

![How Apply & re-run works — propose, unified diff, sandbox apply, re-run check](docs/apply-rerun-flow.jpg)

1. **Propose patch** — Groq (`openai/gpt-oss-20b`) or a deterministic fixture returns a unified diff.
2. **Review** — inspect the diff and explanation in the UI (still suggest-only).
3. **Apply & re-run** — sandbox apply + fixture check → **Sandbox PASS** or **Sandbox FAIL**, and the UI refreshes the applied source / failure detail from the verify result.

![Apply & re-run — Sandbox PASS after verifying a Groq diff](docs/apply-rerun-ui.png)

## Requirements

- Node.js **20+**
- Free Groq API key from [console.groq.com/keys](https://console.groq.com/keys) (optional for fixture demos)

Local path: `/Users/wajidali/Projects/patch-test-pilot`

## Quick start

```bash
cd /Users/wajidali/Projects/patch-test-pilot
cp .env.example .env
# paste GROQ_API_KEY=...

npm install
npm run build
npm test
npm run eval

# terminal 1
npm run dev:api    # http://localhost:8790

# terminal 2
npm run dev:web    # http://localhost:5175
```

Health shows whether Groq is configured: [http://localhost:8790/health](http://localhost:8790/health)

No Ollama. No Docker.

## Example

Failure:

```text
AssertionError: expected 3 to be 2
Expected: 2
Received: 3
```

Source with an off-by-one bug → proposal returns a unified diff removing `+ 1`.

## Packages

| Package | Role |
| --- | --- |
| `@patch-test-pilot/parse` | Parse expected/received from failure logs |
| `@patch-test-pilot/pilot` | Groq client + heuristic fixtures |
| `@patch-test-pilot/verify` | Apply unified diffs + sandbox re-run |
| `@patch-test-pilot/graders` | Diff graders for golden evals |
| `@patch-test-pilot/api` | Express API |
| `@patch-test-pilot/web` | Diff preview UI |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run build` | Build all packages |
| `npm test` | Unit tests |
| `npm run eval` | Golden fixture evals (heuristic) |
| `npm run dev:api` | API on `:8790` |
| `npm run dev:web` | UI on `:5175` |

## License

MIT © Wajid Ali
