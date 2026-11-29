#!/usr/bin/env node
// Verifies every English docs page has a pt-BR and es counterpart with the same file name.
import {readdirSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'i18n');
const source = 'en';
const targets = ['pt-BR', 'es'];
const pages = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mdx')) : []);

const english = pages(join(root, source));
const problems = [];
if (english.length === 0) problems.push(`no pages found in docs/i18n/${source}`);
for (const locale of targets) {
  const have = new Set(pages(join(root, locale)));
  for (const f of english) if (!have.has(f)) problems.push(`docs/i18n/${locale}/${f} is missing`);
  for (const f of have) if (!english.includes(f)) problems.push(`docs/i18n/${locale}/${f} has no English source`);
}
if (problems.length) {
  console.error(`i18n check failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`i18n check passed: ${english.length} pages in ${[source, ...targets].join(', ')}`);
