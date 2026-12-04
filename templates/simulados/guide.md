# How to write a `simulados` brief

`simulados` is the week's mock-exam agenda, as a grid carousel and as stories: the title on
every slide, then each day's schedule and its exams. It is the same piece as
`simulados-semana`, but **everything a brand changed is written in the brief**: the accent
colour, the signature and both calls to action. Use it for a brand or vertical that has no
`simulados-semana-<name>` configuration, or whenever the copy brings its own calls.

## Frontmatter

| Key             | Rule                                                                                                                                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `destaque`      | The accent colour, **in quotes**: `destaque: '#2b314c'`. It paints the logo, the day, the schedule band, both calls and the signature. Without it, ocre's `#c37d2c`. The brand kit's accent never replaces it.                                               |
| `assinatura`    | The line at the bottom of every slide, at most 40 characters, **in quotes** when it starts with `@`: `assinatura: '@estrategiacfc'`. Drawn light and letter-spaced in the accent. **Without it no signature line is drawn**: the template never invents one. |
| `convite`       | The feed's call to action, at most 60 characters, drawn on the **last grid only**, in a pill beside the comment balloon. Without it: `Escreva **SIMULADO** nos comentários para acessar`.                                                                    |
| `convite-story` | The story's call to action, at most 60 characters, drawn on **every story**, in the same pill **with no balloon** (a story sends to a link, not to the comments), above the signature. **Only when written**: without it the stories carry no call.          |
| `selo`          | Optional, 1080×140, glued to the foot of the **last grid slide**, never on a story: `selo: ./selo.png`. Only when the person has the file.                                                                                                                   |

**In both calls the words are Regular and the words between `**…**` are Bold**, both in the
accent: `convite: 'Escreva **SIMULADO** nos comentários para acessar'`. Mark the word the
copy stresses (the keyword to comment, the place to click); with no `**` the whole call is
Regular. The marks work in the frontmatter and in a `::convite` or `::convite-story`
directive alike. `max` counts the words without the `**`.

## Slots

| Slot     | Where                          | Rule                                                                                                                                           |
| -------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `titulo` | directive                      | **Required**, at most 60 characters, usually `Agenda de Simulados`. Drawn on **every** slide. Each line of the block is one line on the slide. |
| `lamina` | directive, repeated 1–12 times | One slide each.                                                                                                                                |

Formats: `formats: [grid, story]`, or one of them when the person asks.

## Normalisation

Inside each `::lamina`, as in `simulados-semana`:

- **A line with one `|` opens a day: `day | schedule`**, such as
  `Domingo 25/10 | Aplicação às 08h30 & correção às 14h`.
- **Each line with no `|` under it is one mock exam** of that day.
- **Day:** weekday with a capital initial and the date `DD/MM`. Check on a calendar that the
  weekday matches the date; if it does not, ask.
- **Schedule:** `Aplicação às 08h30 & correção às 14h` when the copy gives both times.
- **Mock exam:** literal, only trimmed. A mock exam never holds `|`; replace it with `-`.

## How to split into slides

The same `::lamina` becomes the grid **and** the story, so **it has to fit the grid**: about
**3 mock exams in 2 days** fit one slide. A slide that does not fit runs off the bottom; Tyto
warns `W_TEMPLATE_OVERFLOW`.

## Example

```brief
---
template: simulados
formats: [grid, story]
destaque: '#2b314c'
assinatura: '@marca-exemplo'
convite: 'Escreva **SIMULADO** nos comentários para acessar'
convite-story: 'Clique no **link dos stories** para acessar'
---
::titulo
  Agenda de Simulados

::lamina
  Sábado 05/12 | Aplicação às 08h30 & correção às 14h
  1º Simulado Conselho Alfa - Exame de Suficiência
  Simulado de Contabilidade Geral

::lamina
  Domingo 06/12 | Aplicação às 08h30 & correção às 14h
  2º Simulado Conselho Alfa - Exame de Suficiência
```

## Known traps

- A colour or a signature with no quotes breaks the frontmatter: YAML reads `#` as a comment
  and `@` as reserved.
- `simulados` does not read the brand kit's accent or signature: a brief that writes neither
  gets ocre's accent and no signature, whatever brand the piece is for.
