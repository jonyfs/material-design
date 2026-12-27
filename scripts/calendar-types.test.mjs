// The bundled index.d.ts repeats CalendarProps from the component's own d.ts; a prop added to one only is invisible
// to a consumer of the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const props = (file) => {
  const src = readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const body = src.slice(src.indexOf('export interface CalendarProps {'));
  const names = body.slice(0, body.indexOf('\n}')).match(/(?<=(?:^|;) *|^ {2})'?[\w-]+'?(?=\?:)/gm) ?? [];
  return names.map((n) => n.replaceAll("'", '')).sort();
};

test('index.d.ts declares every Calendar prop that Calendar.d.ts does', () => {
  const own = props('../docs/components/Calendar/Calendar.d.ts');
  assert.ok(own.includes('events') && own.includes('defaultEvents') && own.includes('view'), 'the props were read');
  assert.deepEqual(props('../docs/components/index.d.ts'), own);
});
