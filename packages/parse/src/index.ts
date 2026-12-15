import type { ParsedFailure } from '@patch-test-pilot/shared';

export function looksLikeTestFailure(failureLog: string): boolean {
  const text = failureLog.toLowerCase();
  return (
    text.includes('assertionerror') ||
    text.includes('expected') ||
    text.includes('received') ||
    text.includes('fail') ||
    text.includes('✗') ||
    text.includes('×') ||
    /\bat\s+\S+\s*\(/.test(failureLog)
  );
}

export function parseFailureLog(failureLog: string): ParsedFailure {
  const expected =
    failureLog.match(/Expected:\s*(.+)/i)?.[1]?.trim() ??
    failureLog.match(/expected\s+(.+?)\s+to\s+/i)?.[1]?.trim();
  const received =
    failureLog.match(/Received:\s*(.+)/i)?.[1]?.trim() ??
    failureLog.match(/received\s+(.+)/i)?.[1]?.trim();
  const assertion =
    failureLog.match(/AssertionError:\s*(.+)/i)?.[1]?.trim() ??
    failureLog.match(/Error:\s*(.+)/i)?.[1]?.trim();
  const testName =
    failureLog.match(/(?:FAIL|✓|×|✗)\s+(.+)/)?.[1]?.trim() ??
    failureLog.match(/❯\s+(.+)/)?.[1]?.trim();

  return { assertion, expected, received, testName };
}
