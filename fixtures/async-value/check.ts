import assert from 'node:assert/strict';
import { fetchStatus } from './source.ts';

const status = await fetchStatus();
assert.equal(status, 'ready');
console.log('PASS async-value');
