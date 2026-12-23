import type { ParameterValue } from '../openscad/types';

export type GeneratorParameterType = 'number' | 'boolean' | 'string';

export interface GeneratorParameter {
  name: string;
  group: string;
  description: string;
  defaultValue: ParameterValue;
  type: GeneratorParameterType;
  enumOptions?: string[];
}

export interface ParsedGeneratorParameters {
  groups: string[];
  parameters: GeneratorParameter[];
}

const GROUP_HEADER = /^\s*\/\*\s*\[(.*?)\]\s*\*\/\s*$/;
const ASSIGNMENT =
  /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+?);\s*(?:\/\/\s*\[([^\]]*)\])?\s*(?:\/\/.*)?$/;
const COMMENT = /^\s*\/\/(.*)$/;
const NUMBER_LITERAL = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function parseStringLiteral(text: string, lineNumber: number): string {
  if (text.length < 2 || !text.startsWith('"') || !text.endsWith('"')) {
    throw new Error(`Unsupported string literal on line ${lineNumber}: ${text}`);
  }
  return text.slice(1, -1).replace(/\\(["\\])/g, '$1');
}

function parseLiteral(text: string, lineNumber: number): ParameterValue {
  const value = text.trim();
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  if (NUMBER_LITERAL.test(value)) {
    return Number(value);
  }
  if (value.startsWith('"')) {
    return parseStringLiteral(value, lineNumber);
  }
  throw new Error(`Unsupported parameter default on line ${lineNumber}: ${text}`);
}

function parseEnumOptions(raw: string): string[] {
  return raw
    .split(',')
    .map((option) => option.trim())
    .filter((option) => option.length > 0)
    .map((option) => {
      if (option.startsWith('"') && option.endsWith('"')) {
        return option.slice(1, -1);
      }
      return option;
    });
}

/**
 * Parse the exposed Customizer groups from the OpenSCAD generator source.
 *
 * Parameters before `/* [Hidden] *\/` are exposed: each has a `// description`
 * line, an assignment with a literal default, and optional trailing
 * `// [option, ...]` enum values. Hidden parameters and derived expressions are
 * ignored. Unrecognized syntax in an exposed group throws so generator drift
 * fails loudly instead of silently dropping controls.
 */
export function parseGeneratorParameters(source: string): ParsedGeneratorParameters {
  const groups: string[] = [];
  const parameters: GeneratorParameter[] = [];
  let group: string | null = null;
  let groupIsHidden = false;
  let descriptionLines: string[] = [];

  const lines = source.split(/\r?\n/);
  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const groupMatch = GROUP_HEADER.exec(line);
    if (groupMatch) {
      group = groupMatch[1].trim();
      groupIsHidden = group.toLowerCase() === 'hidden';
      descriptionLines = [];
      if (!groupIsHidden && !groups.includes(group)) {
        groups.push(group);
      }
      return;
    }

    if (groupIsHidden) {
      return;
    }

    if (line.trim() === '') {
      descriptionLines = [];
      return;
    }

    const commentMatch = COMMENT.exec(line);
    if (commentMatch) {
      const text = commentMatch[1].trim();
      if (text.length > 0) {
        descriptionLines.push(text);
      }
      return;
    }

    if (group === null) {
      return;
    }

    const assignmentMatch = ASSIGNMENT.exec(line);
    if (!assignmentMatch) {
      throw new Error(
        `Unsupported Customizer line ${lineNumber} in group [${group}]: ${line.trim()}`,
      );
    }

    const name = assignmentMatch[1];
    const defaultValue = parseLiteral(assignmentMatch[2], lineNumber);
    const enumOptions = assignmentMatch[3] ? parseEnumOptions(assignmentMatch[3]) : undefined;
    const description = descriptionLines.join(' ').trim();
    descriptionLines = [];

    if (!description) {
      throw new Error(
        `Missing description comment for exposed parameter "${name}" on line ${lineNumber}`,
      );
    }
    if (enumOptions && enumOptions.length > 0) {
      if (typeof defaultValue !== 'string' || !enumOptions.includes(defaultValue)) {
        throw new Error(
          `Enum default for "${name}" on line ${lineNumber} must be one of: ${enumOptions.join(', ')}`,
        );
      }
    }

    parameters.push({
      name,
      group,
      description,
      defaultValue,
      type:
        typeof defaultValue === 'number'
          ? 'number'
          : typeof defaultValue === 'boolean'
            ? 'boolean'
            : 'string',
      ...(enumOptions && enumOptions.length > 0 ? { enumOptions } : {}),
    });
  });

  return { groups, parameters };
}
