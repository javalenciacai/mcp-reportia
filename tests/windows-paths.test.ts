import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

function containsPrivatePath(content: string): boolean {
  // Incluye rutas nativas, JSON, Git Bash y WSL. Solo admite los ejemplos conocidos.
  const drive = /\b[a-z]:[\\/]+|(?<![\w/])\/(?:mnt\/)?[a-z]\//gi;
  for (const match of content.matchAll(drive)) {
    const tail = content.slice(match.index + match[0].length);
    if (!/^(?:<workspace>[\\/]|path\/server\.js\b)/.test(tail)) {
      return true;
    }
  }
  return /(?<![\w/])\/(?:home|Users)\/[\w.-]+/.test(content);
}

test.each(['home', 'Users'])('detecta rutas personales bajo /%s', (root) => {
  const home = `/${root}/cuenta-demo`;
  expect(containsPrivatePath(home)).toBe(true);
  expect(containsPrivatePath(`ruta = "${home}/projects/repo"`)).toBe(true);
  expect(containsPrivatePath(`docs${home}`)).toBe(false);
  expect(containsPrivatePath(`/${root}/<usuario>/projects/<repo>`)).toBe(false);
});

test('las rutas versionadas usan marcadores de lugar', () => {
  // Solo se inspecciona el contenido, nunca la ruta local del checkout.
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  const violations = files.split('\0').filter(
    (file) => file && containsPrivatePath(readFileSync(file, 'utf8')),
  );
  expect(violations).toEqual([]);
});
