// Enforces the story rules in CLAUDE.md that a script can check: every story file has a Default story,
// the autodocs tag, and no non-English letters (heuristic: any non-ASCII letter). Run with `pnpm check:stories`.
import {globSync, readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// Files temporarily exempt while another change owns them. Remove an entry when its file is fixed;
// the script fails on an entry that no longer needs the exemption, so the list cannot go stale.
export const ALLOWLIST = new Set([
  'src/components/navigation/Tabs.stories.tsx',
  'src/components/forms/Rating.stories.tsx',
  'src/components/expressive/TimePicker.stories.tsx',
  'src/components/expressive/WideNavigationRail.stories.tsx',
  'src/components/navigation/NavigationBar.stories.tsx',
  'src/components/expressive/ExpressiveNavBar.stories.tsx',
]);

export function problemsIn(source) {
  const out = [];
  if (!/export\s+const\s+Default\b/.test(source)) out.push('no `Default` story');
  if (!/tags\s*:\s*\[[^\]]*['"]autodocs['"]/.test(source)) out.push("no `tags: ['autodocs']`");
  const m = source.match(/\p{L}/gu)?.filter((c) => c.charCodeAt(0) > 127);
  if (m?.length) out.push(`non-English letters (${[...new Set(m)].join('')})`);
  return out;
}

export function check(files, allowlist = ALLOWLIST, read = (f) => readFileSync(f, 'utf8')) {
  const errors = [];
  for (const f of files) {
    const problems = problemsIn(read(f));
    if (allowlist.has(f)) {
      if (problems.length === 0) errors.push(`${f}: allowlisted but clean, remove it from ALLOWLIST`);
    } else if (problems.length) errors.push(`${f}: ${problems.join('; ')}`);
  }
  for (const a of allowlist) if (!files.includes(a)) errors.push(`${a}: allowlisted but the file does not exist`);
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = globSync('src/**/*.stories.tsx').map((f) => f.replaceAll('\\', '/')).sort();
  const errors = check(files);
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error(`\ncheck-stories: ${errors.length} problem(s) in ${files.length} story files`);
    process.exit(1);
  }
  console.log(`check-stories: ${files.length} story files ok (${ALLOWLIST.size} allowlisted)`);
}
