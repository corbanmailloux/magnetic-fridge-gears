import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { parseGeneratorParameters } from './parser.ts';

export const GENERATOR_PARAMETERS_MODULE_ID = 'virtual:generator-parameters';
const RESOLVED_MODULE_ID = `\0${GENERATOR_PARAMETERS_MODULE_ID}`;

/**
 * Extracts the generator's Customizer metadata at build time and exposes it as
 * a virtual module, so the browser never ships or runs the SCAD parser.
 */
export function generatorParametersPlugin(generatorPath: string): Plugin {
  const absoluteGeneratorPath = path.resolve(generatorPath);
  return {
    name: 'generator-parameters',
    resolveId(id) {
      if (id === GENERATOR_PARAMETERS_MODULE_ID) {
        return RESOLVED_MODULE_ID;
      }
      return null;
    },
    load(id) {
      if (id !== RESOLVED_MODULE_ID) {
        return null;
      }
      this.addWatchFile(absoluteGeneratorPath);
      const source = fs.readFileSync(absoluteGeneratorPath, 'utf8');
      const parsed = parseGeneratorParameters(source);
      return [
        `export const GENERATOR_GROUPS = ${JSON.stringify(parsed.groups)};`,
        `export const GENERATOR_PARAMETERS = ${JSON.stringify(parsed.parameters)};`,
      ].join('\n');
    },
    handleHotUpdate(context) {
      if (path.resolve(context.file) !== absoluteGeneratorPath) {
        return;
      }
      const module = context.server.moduleGraph.getModuleById(RESOLVED_MODULE_ID);
      if (module) {
        context.server.moduleGraph.invalidateModule(module);
      }
    },
  };
}
