import { readFileSync } from 'node:fs';

import { defineTemplate, parseFormats, parseManifest } from '@tyto/core';
import { compileTemplate } from '@tyto/template-kit/testing';
import { describe, expect, it } from 'vitest';

import { build as buildWritten } from '../src/simulados.js';
import { build } from '../src/template.js';

import type { TemplateBuild } from '@tyto/core';

/**
 * The faces the manifest declares are the ones the composition draws (Tyto ADR 0048).
 *
 * In Tyto's own process the built-ins measured any face; in a plugin's process
 * `context.measure` answers only from the faces the manifest lists, and a face left out
 * measures as nothing, so the title shrinks instead of keeping the built-in's size. Every
 * (family, weight) a frame of any example draws, the seal and the note included, must be
 * declared.
 */

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

const manifestOf = (name: string) => {
  const manifest = parseManifest(read(`../templates/${name}/manifest.yaml`), 'manifest.yaml');
  if (!manifest.ok) throw new Error(manifest.error.map((item) => item.message).join('\n'));
  return manifest.value;
};
const parsedFormats = parseFormats(read('../templates/formats.yaml'), 'formats.yaml');
if (!parsedFormats.ok) throw new Error(parsedFormats.error.map((item) => item.message).join('\n'));
const formats = parsedFormats.value;

/** Every `family weight` a scene's text runs draw, found wherever a run carries a font. */
function facesIn(node: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(node)) {
    for (const item of node) facesIn(item, found);
  } else if (typeof node === 'object' && node !== null) {
    const record = node as Record<string, unknown>;
    const font = record['font'] as { family?: unknown } | undefined;
    if (typeof font?.family === 'string' && typeof record['weight'] === 'number') {
      found.add(`${font.family} ${String(record['weight'])}`);
    }
    for (const value of Object.values(record)) facesIn(value, found);
  }
  return found;
}

const CASES: readonly { name: string; draw: TemplateBuild; examples: readonly string[] }[] = [
  { name: 'simulados-semana', draw: build, examples: ['roxo', 'ocre', 'vinho'] },
  // `cfc` draws the story's call and the signature, `padrao` neither.
  { name: 'simulados', draw: buildWritten, examples: ['cfc', 'padrao'] },
];

describe.each(CASES)('the faces $name declares', ({ name, draw, examples }) => {
  it('cover every face the examples draw, signature, note and bold included', async () => {
    const manifest = manifestOf(name);
    const template = defineTemplate(manifest, draw);
    const drawn = new Set<string>();
    for (const example of examples) {
      const result = await compileTemplate({
        brief: read(`../templates/${name}/examples/${example}.brief`),
        template,
        formats,
      });
      if (!result.ok) throw new Error(result.error.map((item) => item.message).join('\n'));
      facesIn(result.value.scene, drawn);
    }
    const declared = (manifest.faces ?? []).map((face) => `${face.family} ${String(face.weight)}`);

    expect(drawn.size).toBeGreaterThan(0);
    expect([...drawn].sort()).toEqual([...declared].sort());
  });
});
