import { readFileSync } from 'node:fs';

import { defineTemplate, parseFormats, parseManifest } from '@tyto/core';
import { OCRE, PLACEHOLDER_SIGNATURE } from '@tyto/house-style';
import { compileTemplate } from '@tyto/template-kit/testing';
import { describe, expect, it } from 'vitest';

import { CONVITE_DEFAULT, DESTAQUE_DEFAULT, build } from '../src/simulados.js';

import type { BrandKit } from '@tyto/core';

/**
 * `simulados`: what the brief controls, and that nothing else does.
 *
 * Every assertion reads the scene, not the HTML, so it can ask which frame a node is on and
 * what weight each run of a call is drawn in.
 */

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

const manifest = parseManifest(read('../templates/simulados/manifest.yaml'), 'manifest.yaml');
if (!manifest.ok) throw new Error(manifest.error.map((item) => item.message).join('\n'));
const template = defineTemplate(manifest.value, build);
const parsedFormats = parseFormats(read('../templates/formats.yaml'), 'formats.yaml');
if (!parsedFormats.ok) throw new Error(parsedFormats.error.map((item) => item.message).join('\n'));
const formats = parsedFormats.value;

const CFC = read('../templates/simulados/examples/cfc.brief');
const PADRAO = read('../templates/simulados/examples/padrao.brief');

interface Run {
  readonly text: string;
  readonly weight?: number;
  readonly color?: unknown;
}
interface Node {
  readonly name?: string;
  readonly runs?: readonly Run[];
  readonly children?: readonly Node[];
  readonly stroke?: { readonly paint?: { readonly color?: unknown } };
}
interface Frame extends Node {
  readonly format: string;
}

/** Every frame of the compiled brief, in order, with the diagnostics of the compile. */
async function compiled(
  brief: string,
  kit?: BrandKit,
): Promise<{ frames: Frame[]; codes: string[]; html: string }> {
  const result = await compileTemplate({
    brief,
    template,
    formats,
    ...(kit === undefined ? {} : { brandKits: new Map([['ocre', kit]]) }),
  });
  if (!result.ok) throw new Error(result.error.map((item) => item.message).join('\n'));
  const scene = result.value.scene as unknown as { artworks: { frames: Frame[] }[] };
  return {
    frames: scene.artworks.flatMap((artwork) => artwork.frames),
    codes: result.diagnostics.map((diagnostic) => diagnostic.code),
    html: result.value.frames.map((frame) => frame.html).join('\n'),
  };
}

/** Every node named `name` under `node`. */
function named(node: Node, name: string, found: Node[] = []): Node[] {
  if (node.name === name) found.push(node);
  for (const child of node.children ?? []) named(child, name, found);
  return found;
}

/** A call's words as `[text, weight]` pairs, the way the frame draws them. */
const weightsOf = (frame: Frame): [string, number | undefined][] =>
  named(frame, 'cta').flatMap((node) =>
    (node.runs ?? []).map((run): [string, number | undefined] => [run.text, run.weight]),
  );

const callText = (frame: Frame): string =>
  weightsOf(frame)
    .map(([text]) => text)
    .join('');

/** The brief with one frontmatter line taken out. */
const without = (brief: string, key: string): string =>
  brief
    .split('\n')
    .filter((line) => !line.startsWith(`${key}:`))
    .join('\n');

describe('the story call to action', () => {
  it('is drawn on every story when the brief writes it, with no balloon', async () => {
    const { frames } = await compiled(CFC);
    const stories = frames.filter((frame) => frame.format === 'story');

    expect(stories).toHaveLength(2);
    for (const story of stories) {
      expect(named(story, 'call-to-link')).toHaveLength(1);
      expect(callText(story)).toBe('Clique no link dos stories para acessar');
      expect(named(story, 'balloon')).toEqual([]);
    }
  });

  it('is drawn on no story when the brief does not write it', async () => {
    const { frames } = await compiled(without(CFC, 'convite-story'));
    const stories = frames.filter((frame) => frame.format === 'story');

    expect(stories).toHaveLength(2);
    for (const story of stories) {
      expect(named(story, 'call-to-link')).toEqual([]);
      expect(named(story, 'cta')).toEqual([]);
    }
  });

  it('is never drawn on a grid', async () => {
    const { frames } = await compiled(CFC);

    for (const grid of frames.filter((frame) => frame.format === 'grid')) {
      expect(named(grid, 'call-to-link')).toEqual([]);
    }
  });
});

describe('the feed call to action', () => {
  it('is drawn on the last grid only, beside the balloon', async () => {
    const { frames } = await compiled(CFC);
    const grids = frames.filter((frame) => frame.format === 'grid');

    expect(grids).toHaveLength(2);
    expect(named(grids[0]!, 'call-to-comment')).toEqual([]);
    expect(named(grids[1]!, 'call-to-comment')).toHaveLength(1);
    expect(named(grids[1]!, 'balloon')).toHaveLength(1);
  });

  it('says the default call when the brief writes none', async () => {
    const { frames } = await compiled(without(CFC, 'convite'));
    const last = frames.filter((frame) => frame.format === 'grid').at(-1)!;

    expect(callText(last)).toBe(CONVITE_DEFAULT.replaceAll('**', ''));
    expect(weightsOf(last)).toContainEqual(['SIMULADO', 700]);
  });
});

describe('the highlighted words', () => {
  it('draw `**…**` Bold and the rest Regular, written in the frontmatter', async () => {
    const { frames, codes } = await compiled(CFC);
    const story = frames.find((frame) => frame.format === 'story')!;
    const last = frames.filter((frame) => frame.format === 'grid').at(-1)!;

    expect(weightsOf(story)).toEqual([
      ['Clique no ', 400],
      ['link dos stories', 700],
      [' para acessar', 400],
    ]);
    expect(weightsOf(last)).toEqual([
      ['Escreva ', 400],
      ['SIMULADO', 700],
      [' nos comentários para acessar', 400],
    ]);
    expect(codes).not.toContain('W_MARKUP_IN_FRONTMATTER');
  });

  it('draw `**…**` Bold and the rest Regular, written as a directive', async () => {
    const { frames } = await compiled(PADRAO);
    const grid = frames.find((frame) => frame.format === 'grid')!;

    expect(weightsOf(grid)).toEqual([
      ['Comente ', 400],
      ['EU QUERO', 700],
      [' para receber o link', 400],
    ]);
  });

  it('draw a call with no marks all Regular', async () => {
    const brief = CFC.replace(
      "convite: 'Escreva **SIMULADO** nos comentários para acessar'",
      "convite: 'Clique no link dos stories para acessar'",
    );
    const { frames } = await compiled(brief);
    const last = frames.filter((frame) => frame.format === 'grid').at(-1)!;

    expect(weightsOf(last)).toEqual([['Clique no link dos stories para acessar', 400]]);
  });
});

describe('the accent', () => {
  it("defaults to ocre's, the manifest's default and the code's", async () => {
    expect(DESTAQUE_DEFAULT).toBe(OCRE.accent);
    expect(manifest.value.values?.['destaque']).toEqual({ type: 'color', default: OCRE.accent });
    expect((await compiled(PADRAO)).html).toContain(OCRE.accent);
  });

  it("is the brief's `destaque`, over the brand kit's accent", async () => {
    const { html } = await compiled(CFC, { colors: { accent: '#123456' } });

    expect(html).toContain('#2b314c');
    expect(html).not.toContain('#123456');
    expect(html).not.toContain(OCRE.accent);
  });
});

describe('the signature', () => {
  it("is the brief's `assinatura` on every slide, never the kit's", async () => {
    const { frames, html } = await compiled(CFC, { signature: '@kit-signature' });

    for (const frame of frames) {
      expect(named(frame, 'signature').flatMap((node) => node.runs ?? [])).toEqual([
        expect.objectContaining({ text: '@marca-exemplo', weight: 300 }),
      ]);
    }
    expect(html).not.toContain('@kit-signature');
  });

  it('is not drawn when the brief writes none', async () => {
    const { frames, html } = await compiled(PADRAO, { signature: '@kit-signature' });

    for (const frame of frames) expect(named(frame, 'sign-off')).toEqual([]);
    expect(html).not.toContain('@kit-signature');
    expect(html).not.toContain(PLACEHOLDER_SIGNATURE);
  });
});
