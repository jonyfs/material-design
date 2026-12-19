import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkAliasPackage} from './typecheck.mjs';

test('typecheck accepts the typescript-7 alias only when it is typescript 7.x', () => {
  assert.doesNotThrow(() => checkAliasPackage({name: 'typescript', version: '7.0.2'}));
  assert.doesNotThrow(() => checkAliasPackage({name: 'typescript', version: '7.1.2'}));
});

test('typecheck refuses a squatted or wrong package behind the typescript-7 name', () => {
  assert.throws(() => checkAliasPackage({name: 'typescript-7', version: '7.0.2'}), /typescript-7/);
  assert.throws(() => checkAliasPackage({name: 'typescript', version: '5.9.3'}), /7\./);
  assert.throws(() => checkAliasPackage({name: 'typescript', version: '8.0.0'}), /7\./);
});
