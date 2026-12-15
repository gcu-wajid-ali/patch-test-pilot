import { config as loadEnv } from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { z } from 'zod';
import {
  getPlannerSetting,
  hasGroqKey,
  listFixtures,
  proposePatch,
} from '@patch-test-pilot/pilot';
import { runGoldenEval } from './eval.js';
import { store } from './store.js';

loadEnv({ path: join(dirname(fileURLToPath(import.meta.url)), '../../../.env') });

const app = express();
const port = Number(process.env.PORT ?? 8790);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'patch-test-pilot-api',
    plannerSetting: getPlannerSetting(),
    groqConfigured: hasGroqKey(),
  });
});

app.get('/v1/fixtures', (_req, res) => {
  res.json({
    items: listFixtures().map((fixture) => ({
      id: fixture.id,
      failureLog: fixture.failureLog,
      source: fixture.source,
      explanation: fixture.explanation,
    })),
  });
});

app.get('/v1/patches', (_req, res) => {
  res.json({ items: store.list() });
});

app.get('/v1/patches/:id', (req, res) => {
  const proposal = store.get(req.params.id);
  if (!proposal) {
    res.status(404).json({ error: 'Patch not found' });
    return;
  }
  res.json(proposal);
});

app.post('/v1/patches', async (req, res) => {
  const parsed = z
    .object({
      failureLog: z.string().min(1).max(20000),
      source: z.string().min(1).max(20000),
      fileName: z.string().max(200).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  try {
    const proposal = await proposePatch(parsed.data);
    store.save(proposal);
    res.status(201).json(proposal);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
});

app.get('/v1/eval', (_req, res) => {
  res.json({ summary: store.getEval() });
});

app.post('/v1/eval', async (_req, res) => {
  try {
    const summary = await runGoldenEval();
    store.saveEval(summary);
    res.json(summary);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ error: message });
  }
});

app.listen(port, () => {
  console.log(`patch-test-pilot api listening on http://localhost:${port}`);
});
