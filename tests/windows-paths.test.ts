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
  // Solo cubrimos rutas directas y file:/// sin autoridad. Excluimos file://localhost
  // y la doble barra tras la raíz porque son formas poco habituales que exigirían
  // interpretar la autoridad o normalizar separadores en texto libre.
  return /(?<![\p{L}\p{N}\p{M}_.~\/-])(?:file:\/\/)?\/(?:home|Users)\/(?:[\p{L}\p{N}_.-]|%[0-9a-f]{2})/iu.test(content);
}

test.each(['home', 'Users'])('detecta iniciales codificadas bajo %s', (root) => {
  expect(containsPrivatePath(`file:///${root}/%64emo`)).toBe(true);
  expect(containsPrivatePath(`file:///${root}/%C3%B1andú`)).toBe(true);
  expect(containsPrivatePath(`docs/${root}/%64emo`)).toBe(false);
  expect(containsPrivatePath(`/${root}/%GG`)).toBe(false);
});

test.each(['HOME', 'USERS', 'HoMe', 'users'])('detecta variantes de /%s', (root) => {
  expect(containsPrivatePath(`/${root}/demo`)).toBe(true);
  expect(containsPrivatePath(`file:///${root}/%64emo`)).toBe(true);
  expect(containsPrivatePath(`docs/${root}/demo`)).toBe(false);
});

test('deja fuera las autoridades locales y las barras duplicadas', () => {
  for (const root of ['home', 'Users']) {
    expect(containsPrivatePath(`file://localhost/${root}/x`)).toBe(false);
    expect(containsPrivatePath(`/${root}//x`)).toBe(false);
  }
});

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
