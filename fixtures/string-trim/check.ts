import assert from 'node:assert/strict';
import { normalizeName } from './source.ts';

assert.equal(normalizeName(' Ada '), 'ada');
assert.equal(normalizeName('BOB'), 'bob');
console.log('PASS string-trim');
