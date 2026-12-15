import assert from 'node:assert/strict';
import { uniqueCount } from './source.ts';

assert.equal(uniqueCount(['a', 'b', 'a']), 2);
assert.equal(uniqueCount(['x']), 1);
console.log('PASS array-length');
