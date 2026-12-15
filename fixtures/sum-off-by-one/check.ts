import assert from 'node:assert/strict';
import { sum } from './source.ts';

assert.equal(sum(1, 1), 2);
assert.equal(sum(2, 3), 5);
console.log('PASS sum-off-by-one');
