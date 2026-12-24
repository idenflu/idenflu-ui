import { readFile, writeFile } from 'node:fs/promises';

// A multiset, not a per-file budget. Renaming a selector or adding a second
// occurrence is a new finding. Unrelated line moves do not invalidate review.
export function compareExceptions(findings, exceptions) {
  const pending = new Map(), errors = [], remaining = {};
  const key = (rule, file, detail) => JSON.stringify([rule, file, detail]);
  for (const [rule, { issue, reason, files }] of Object.entries(exceptions)) {
    if (!/^#\d+$/.test(issue) || !reason?.trim() || !Object.keys(files).length)
      throw new Error(`Missing issue, reason or files for ${rule}`);
    for (const [file, details] of Object.entries(files)) {
      if (!details.length) throw new Error(`Empty exception for ${file} [${rule}]`);
      for (const detail of details) {
        const id = key(rule, file, detail);
        pending.set(id, (pending.get(id) ?? 0) + 1);
      }
    }
  }
  for (const { rule, file, line, detail } of findings) {
    const id = key(rule, file, detail);
    if (!pending.get(id)) {
      errors.push(`${file}:${line} [${rule}] ${detail}`);
      continue;
    }
    pending.set(id, pending.get(id) - 1);
    const group = remaining[rule] ??= { ...exceptions[rule], files: {} };
    (group.files[file] ??= []).push(detail);
  }
  const stale = [];
  for (const [id, count] of pending) {
    const [rule, file, detail] = JSON.parse(id);
    if (count) stale.push(`Unused exception ${exceptions[rule].issue} ${file} [${rule}] ${detail} ×${count}`);
  }
  return { errors, stale, remaining };
}

export async function checkExceptions(findings, path, { prune = false } = {}) {
  const data = JSON.parse(await readFile(path, 'utf8'));
  const { errors, stale, remaining } = compareExceptions(findings, data);
  if (!prune) errors.push(...stale);
  if (errors.length) throw new Error(errors.join('\n'));
  if (prune && stale.length) await writeFile(path, JSON.stringify(remaining, null, 2) + '\n');
}
