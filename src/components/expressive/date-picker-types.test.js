import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

/** The member names of an interface as written in `file`. */
function members(file, name) {
  const source = ts.createSourceFile(file, readFileSync(new URL(file, import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true);
  const found = source.statements.find((s) => ts.isInterfaceDeclaration(s) && s.name.text === name);
  assert.ok(found, `${name} in ${file}`);
  return found.members.map((m) => m.name.getText()).sort();
}

for (const name of ['DatePickerProps', 'DatePickerLabels']) {
  test(`docs/components/index.d.ts declares every member of ${name}`, () => {
    assert.deepStrictEqual(members('../../../docs/components/index.d.ts', name), members('./DatePicker.tsx', name));
  });
}
