/**
 * The plugin's entry: one template pack of two code templates. `simulados-semana` takes the
 * accent and the signature from the brand kit a configuration picks; `simulados` draws the
 * same piece with every brand difference written in the brief.
 *
 * Tyto reads the manifests from `templates/` itself (Tyto ADR 0046), so the pack lists none.
 * The folder holds no `template.ts`: the code is this bundle's, and Tyto calls `build` in the
 * plugin's own process by the template's manifest name (Tyto ADR 0048).
 */

import { build as buildMockExamsWritten } from './simulados.js';
import { build as buildMockExams } from './template.js';

import type { TemplateBuild, TemplateContext } from '@tyto/core';
import type { PluginHost } from '@tyto/plugin-api';

const BUILDS: Readonly<Record<string, TemplateBuild>> = {
  'simulados-semana': buildMockExams,
  simulados: buildMockExamsWritten,
};

export function activate(host: PluginHost): void {
  host.registerTemplatePack({
    id: 'simulados-semana',
    templates: [],
    directory: 'templates',
    build: (template: string, context: TemplateContext) => {
      const build = BUILDS[template];
      if (build === undefined) {
        throw new Error(`simulados-semana draws no template named '${template}'.`);
      }
      return build(context);
    },
  });
}
