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
  return /(?<![\p{L}\p{N}\p{M}_.~\/-])(?:file:\/\/)?\/(?:home|Users)\/[\p{L}\p{N}_.-]/u.test(content);
}

test.each(['home', 'Users'])('detecta rutas personales bajo /%s', (root) => {
  const home = `/${root}/cuenta-demo`;
  expect(containsPrivatePath(home)).toBe(true);
  expect(containsPrivatePath(`ruta = "${home}/projects/repo"`)).toBe(true);
  expect(containsPrivatePath(`file://${home}/repo`)).toBe(true);
  expect(containsPrivatePath(`/${root}/ñandú`)).toBe(true);
  expect(containsPrivatePath(`file:///${root}/東京/repo`)).toBe(true);
});

test.each(['home', 'Users'])('permite rutas relativas y marcadores bajo %s', (root) => {
  for (const prefix of ['.', '..', 'docs', 'src', '~', 'café']) {
    expect(containsPrivatePath(`${prefix}/${root}/bob`)).toBe(false);
  }
  expect(containsPrivatePath(`./${root}/x`)).toBe(false);
  expect(containsPrivatePath('~/projects/repo')).toBe(false);
  expect(containsPrivatePath(`file:///${root}/<user>/repo`)).toBe(false);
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
