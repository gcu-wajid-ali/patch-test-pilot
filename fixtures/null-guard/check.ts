import assert from 'node:assert/strict';
import { labelOf } from './source.ts';

assert.equal(labelOf({ name: 'Ada' }), 'Ada');
assert.equal(labelOf(null), 'anonymous');
console.log('PASS null-guard');
