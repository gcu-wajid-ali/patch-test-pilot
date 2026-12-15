import assert from 'node:assert/strict';
import { test } from 'node:test';
import { looksLikeTestFailure, parseFailureLog } from './index.js';

test('parses expected/received', () => {
  const parsed = parseFailureLog('AssertionError: expected 2 to be 3\nExpected: 3\nReceived: 2');
  assert.equal(parsed.expected, '3');
  assert.equal(parsed.received, '2');
  assert.ok(looksLikeTestFailure(parsed.assertion ?? 'AssertionError'));
});
