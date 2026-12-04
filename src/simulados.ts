/**
 * `simulados` — the week's mock-exam agenda, with everything a brand changed written in the
 * brief.
 *
 * The piece is `simulados-semana`'s: `@tyto/house-style`'s `simuladosDaSemana`, mirrored
 * here from the 0.9.0 this repository installs, with its tokens and pieces imported rather than
 * copied. What `simulados-semana` took from a brand kit now comes from the brief, so one
 * template serves a new vertical with no configuration and no kit release:
 *
 * - **The accent** is the declared value `destaque` (`destaque: '#2b314c'` in the
 *   frontmatter). The brand kit's accent never overrides it; the kit only lends its logo's
 *   shape, which the accent paints.
 * - **The signature** is the `assinatura` slot, drawn as the house's signature: light,
 *   tracked, in the accent. A brief that writes none draws no sign-off line.
 * - **The feed's call to action** is `convite`, on the last grid, in a pill beside the comment
 *   balloon, as before; without it the grid says `Escreva **SIMULADO** nos comentários para
 *   acessar`.
 * - **The story's call to action** is `convite-story`, drawn on every story in the same pill,
 *   with no balloon, and only when the brief writes it.
 *
 * In both calls the words are Regular and the words marked `**…**` Bold, both in the accent:
 * `simulados-semana` draws the whole call Bold. Both slots take the marks in the frontmatter
 * too (`frontmatterMarks`), where they arrive as written and are read here.
 */

import { colorValue, frame, group, run, solid, text } from '@tyto/core/template';
import {
  BALLOON,
  BOOK,
  CTA,
  EDGE,
  EXAM_STYLE,
  FACE,
  LIGHT,
  MARGIN,
  OCRE,
  PAPER,
  SAFETY,
  SIGN_OFF_BOX,
  SIGNATURE_TRACKING,
  TABLE,
  TITLE,
  TITLE_LINE,
  TITLE_STYLE,
  TYPE,
  examTable,
  logo,
  sealOf,
} from '@tyto/house-style';
import {
  at,
  block,
  buttonRow,
  grownTextBlock,
  mark,
  naturalWidth,
  plain,
  reportOverflow,
  richTextOfPlain,
  rowGroups,
  sealed,
  slotTable,
  stack,
  textBlock,
} from '@tyto/template-kit';

import type { RichText, TemplateBuild, TemplateContext } from '@tyto/core';
import type { Block, ButtonStyle } from '@tyto/template-kit';

/** The accent where neither the brief nor a configuration sets `destaque`: ocre's. */
export const DESTAQUE_DEFAULT = OCRE.accent;

/** The feed's call to action where the brief writes no `convite`. */
export const CONVITE_DEFAULT = 'Escreva **SIMULADO** nos comentários para acessar';

type Measure = TemplateContext['measure'];

export const build: TemplateBuild = (context) => {
  const accent = colorValue(context, 'destaque', DESTAQUE_DEFAULT);
  const story = context.format === 'story';
  const room = context.size.w - MARGIN * 2;

  const lamina = richTextOf(context, 'lamina') ?? [];
  const table = slotTable(examTable(accent), {
    text: lamina,
    width: tableWidth(lamina, context.measure),
    measure: context.measure,
  });

  const lastGrid = !story && context.artwork.index === context.artwork.count - 1;
  const call = story
    ? markedOf(context, 'convite-story')
    : lastGrid
      ? (markedOf(context, 'convite') ?? richTextOfPlain(CONVITE_DEFAULT))
      : undefined;
  const body =
    call === undefined
      ? table
      : stack({
          gap: CTA.gap,
          items: [table, callToAction(call, accent, room, context.measure, !story)],
        });

  const middle = stack({
    name: 'middle',
    gap: TITLE.gap,
    items: [...titleOf(context, room), body],
  });

  const page = sealed(context.size, sealOf(context));
  const chrome = story ? undefined : logo(context.brand, accent);
  const top = chrome === undefined ? EDGE.top : EDGE.top + chrome.height + SAFETY;
  const middleX = (page.size.w - middle.width) / 2;
  const middleY = Math.max(top, (page.size.h - middle.height) / 2);

  const words = signatureOf(context);
  const signature = words === undefined ? undefined : signOff(words, accent, middle.width);
  const signatureY = middleY + middle.height + SAFETY;
  reportOverflow(
    context.report,
    signature === undefined ? middleY + middle.height : signatureY + signature.height,
    page.size.h,
  );

  return frame({
    format: context.format,
    size: context.size,
    idPrefix: context.idPrefix,
    background: solid(PAPER),
    children: [
      ...(chrome === undefined ? [] : [at(middleX, EDGE.top, chrome)]),
      at(middleX, middleY, middle),
      ...(signature === undefined ? [] : [at(middleX, signatureY, signature)]),
      ...page.seal,
    ],
  });
};

/**
 * A call to action: the words in an outlined pill in the accent, Regular with their `**…**`
 * Bold, and the comment balloon beside it when `balloon` — the feed's call to comment. The
 * story's call sends to a link, so it has no balloon, and its pill may take the whole room.
 */
export function callToAction(
  words: RichText,
  accent: string,
  width: number,
  measure: Measure,
  balloon: boolean,
): Block {
  const style = { font: FACE, size: TYPE.cta, weight: BOOK, color: accent };
  const balloonRoom = balloon ? CTA.balloonGap + CTA.balloon : 0;
  const natural = naturalWidth(words, style, measure);
  const pill =
    natural === undefined
      ? width - balloonRoom
      : Math.min(width - balloonRoom, natural + CTA.padding * 2);

  const bare: ButtonStyle = {
    height: CTA.height,
    radius: 0,
    padding: { left: 0, right: 0 },
    gap: 0,
  };
  return buttonRow(
    [
      {
        name: 'cta-pill',
        style: { ...bare, radius: CTA.height / 2, stroke: { color: accent, width: CTA.stroke } },
        words: textBlock(words, { w: pill, h: CTA.height }, style, {
          name: 'cta',
          align: 'center',
          valign: 'middle',
          overflow: 'shrink',
        }),
      },
      // The balloon sits in `words`, as in house-style 0.9.0, until the kit installed here
      // can hold an icon alone (TYTO-884).
      ...(balloon
        ? [
            {
              name: 'cta-balloon',
              style: bare,
              words: mark(BALLOON, CTA.balloon, accent, 'balloon'),
            },
          ]
        : []),
    ],
    { gap: CTA.balloonGap, name: balloon ? 'call-to-comment' : 'call-to-link' },
  );
}

/** The signature line: light, tracked and in the accent, as the house signs. */
function signOff(words: string, accent: string, width: number): Block {
  const line = text({
    name: 'signature',
    runs: [run(words, { font: FACE, size: TYPE.signature, weight: LIGHT, color: accent })],
    box: { w: width, h: SIGN_OFF_BOX },
    align: 'left',
    valign: 'top',
    letterSpacing: SIGNATURE_TRACKING,
  });
  return block(width, SIGN_OFF_BOX, group({ name: 'sign-off', children: [line] }));
}

/** The brief's `assinatura`, as one line of plain text, or nothing when it wrote none. */
function signatureOf(context: TemplateContext): string | undefined {
  const value = richTextOf(context, 'assinatura');
  const words = value === undefined ? '' : plain(value).replace(/\s+/gu, ' ').trim();
  return words === '' ? undefined : words;
}

/**
 * A call slot's words with their marks read. A `::convite` directive arrives parsed, its
 * `**…**` already bold; a frontmatter value arrives as one run of the words as written, so its
 * marks are read here (the slot declares `frontmatterMarks`).
 */
export function markedOf(context: TemplateContext, name: string): RichText | undefined {
  const value = richTextOf(context, name);
  if (value === undefined || plain(value).trim() === '') return undefined;
  const asWritten = value.every((inline) => inline.kind === 'text');
  return asWritten ? richTextOfPlain(plain(value).trim()) : value;
}

/** As wide as the slide's longest exam needs, between the table's width and its maximum. */
function tableWidth(lamina: RichText, measure: Measure): number {
  let widest: number = TABLE.width;
  for (const group of rowGroups(lamina, 1, true, 2)) {
    for (const [exam = []] of group.rows) {
      const natural = naturalWidth(exam, EXAM_STYLE, measure);
      if (natural === undefined) return TABLE.width;
      widest = Math.max(widest, natural + TABLE.padding * 2);
    }
  }
  return Math.min(TABLE.maxWidth, widest);
}

function titleOf(context: TemplateContext, room: number): Block[] {
  const titulo = richTextOf(context, 'titulo');
  if (titulo === undefined) return [];
  const natural = naturalWidth(titulo, TITLE_STYLE, context.measure);
  const width = natural === undefined ? room : Math.min(room, natural);
  return [
    grownTextBlock(titulo, width, TITLE_LINE, TITLE_STYLE, context.measure, { name: 'title' }),
  ];
}

function richTextOf(context: TemplateContext, name: string): RichText | undefined {
  const value = context.slots[name]?.value;
  return value?.kind === 'rich-text' ? value.text : undefined;
}
