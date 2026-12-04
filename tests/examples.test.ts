import { readFileSync } from 'node:fs';

import { defineTemplate, parseFormats, parseManifest } from '@tyto/core';
import { compileTemplate } from '@tyto/template-kit/testing';
import { describe, expect, it } from 'vitest';

import { build as buildWritten } from '../src/simulados.js';
import { build } from '../src/template.js';

import type { TemplateBuild } from '@tyto/core';

/**
 * Each example brief, compiled the way Tyto compiles it (Tyto ADR 0152), against the HTML the
 * template produced last time it was reviewed, one file per frame.
 *
 * Nothing is measured and every face is a placeholder, so the snapshot moves when the
 * composition does and not when a machine has another font. No brand kit either: the logo and
 * signature are the house's and stay out of this public repository.
 */

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

const templateOf = (name: string, draw: TemplateBuild) => {
  const manifest = parseManifest(read(`../templates/${name}/manifest.yaml`), 'manifest.yaml');
  if (!manifest.ok) throw new Error(manifest.error.map((item) => item.message).join('\n'));
  return defineTemplate(manifest.value, draw);
};
const TEMPLATES = {
  'simulados-semana': templateOf('simulados-semana', build),
  simulados: templateOf('simulados', buildWritten),
};
const parsedFormats = parseFormats(read('../templates/formats.yaml'), 'formats.yaml');
if (!parsedFormats.ok) throw new Error(parsedFormats.error.map((item) => item.message).join('\n'));
const formats = parsedFormats.value;

// `simulados`' snapshots carry its name; `simulados-semana`'s keep their bare names, so adding
// the second template moved none of the first's files.
const EXAMPLES = [
  { template: 'simulados-semana', name: 'roxo', snapshot: 'roxo', frames: ['story'] },
  {
    template: 'simulados-semana',
    name: 'ocre',
    snapshot: 'ocre',
    frames: ['grid', 'grid', 'story', 'story'],
  },
  { template: 'simulados-semana', name: 'vinho', snapshot: 'vinho', frames: ['grid', 'story'] },
  {
    template: 'simulados',
    name: 'cfc',
    snapshot: 'simulados-cfc',
    frames: ['grid', 'grid', 'story', 'story'],
  },
  {
    template: 'simulados',
    name: 'padrao',
    snapshot: 'simulados-padrao',
    frames: ['grid', 'story'],
  },
] as const;

describe.each(EXAMPLES)('the $template example $name', ({ template, name, snapshot, frames }) => {
  it(`compiles to ${frames.length} frames, each as drawn last time`, async () => {
    const result = await compileTemplate({
      brief: read(`../templates/${template}/examples/${name}.brief`),
      template: TEMPLATES[template],
      formats,
    });
    if (!result.ok) throw new Error(result.error.map((item) => item.message).join('\n'));

    expect([...result.value.frames.map((frame) => frame.format)].sort()).toEqual(
      [...frames].sort(),
    );
    for (const [index, frame] of result.value.frames.entries()) {
      await expect(frame.html).toMatchFileSnapshot(
        `./__snapshots__/${snapshot}-${index + 1}-${frame.format}.html`,
      );
    }
  });
});
