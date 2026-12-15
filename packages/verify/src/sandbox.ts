import { mkdtemp, rm, writeFile, cp, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { applyUnifiedDiff } from './apply.js';
import type { VerifyResult } from '@patch-test-pilot/shared';

function runCommand(
  command: string,
  args: string[],
  cwd: string,
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: process.env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

export async function verifyPatchInSandbox(options: {
  source: string;
  diff: string;
  fileName?: string;
  checkPath?: string;
}): Promise<VerifyResult> {
  const started = Date.now();
  if (!options.diff.trim()) {
    return {
      passed: false,
      applied: false,
      detail: 'No diff to apply',
      durationMs: Date.now() - started,
    };
  }

  let patched: string;
  try {
    patched = applyUnifiedDiff(options.source, options.diff);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      passed: false,
      applied: false,
      detail: `Failed to apply diff: ${message}`,
      durationMs: Date.now() - started,
      patchedSource: undefined,
    };
  }

  if (!options.checkPath) {
    return {
      passed: true,
      applied: true,
      detail: 'Diff applied in memory (no check script provided)',
      durationMs: Date.now() - started,
      patchedSource: patched,
    };
  }

  try {
    await access(options.checkPath);
  } catch {
    return {
      passed: false,
      applied: true,
      detail: `Check script not found: ${options.checkPath}`,
      durationMs: Date.now() - started,
      patchedSource: patched,
    };
  }

  const dir = await mkdtemp(join(tmpdir(), 'patch-test-pilot-'));
  try {
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({ type: 'module', private: true }),
      'utf8',
    );
    await writeFile(join(dir, 'source.ts'), patched, 'utf8');
    await cp(options.checkPath, join(dir, 'check.ts'));

    const result = await runCommand('npx', ['tsx', 'check.ts'], dir);
    const output = `${result.stdout}\n${result.stderr}`.trim();
    return {
      passed: result.code === 0,
      applied: true,
      detail:
        result.code === 0
          ? output || 'Sandbox test passed'
          : output || `Sandbox test failed (exit ${result.code})`,
      durationMs: Date.now() - started,
      patchedSource: patched,
      exitCode: result.code,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
