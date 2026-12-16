import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('las rutas de Windows versionadas usan marcadores de lugar', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  // Incluye rutas nativas, JSON, Git Bash y WSL. Solo admite los ejemplos conocidos.
  const drive = /\b[a-z]:[\\/]+|(?<![\w/])\/(?:mnt\/)?[a-z]\//gi;
  const violations: string[] = [];
  for (const file of files.split('\0').filter(Boolean)) {
    const content = readFileSync(file, 'utf8');
    for (const match of content.matchAll(drive)) {
      const tail = content.slice(match.index + match[0].length);
      if (!/^(?:<workspace>[\\/]|path\/server\.js\b)/.test(tail)) {
        violations.push(file);
      }
    }
  }
  expect(violations).toEqual([]);
});
