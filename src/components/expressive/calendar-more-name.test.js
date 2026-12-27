/* #447 N2: the Portuguese "+N" names are checked from the source, as stories carry English only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');

test('pt-BR names a "+N" that opens the list or only moves the date', () => {
  assert.match(src, /'pt-BR': \{dayList: \(d: string\) => `Ver \$\{d\} na lista`, dayGo: \(d: string\) => `Ir para \$\{d\}`/);
});
