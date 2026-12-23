/// <reference types="vite/client" />

declare module '*.scad?raw' {
  const content: string;
  export default content;
}

declare module 'virtual:generator-parameters' {
  import type { GeneratorParameter } from './lib/parameters/parser';

  export const GENERATOR_GROUPS: string[];
  export const GENERATOR_PARAMETERS: GeneratorParameter[];
}
