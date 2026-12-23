import { OpenScadWorkerError } from '../openscad/client';

function splitLogLines(logs: string[]): string[] {
  return logs.flatMap((entry) => entry.replace(/\r\n?/g, '\n').split('\n'));
}

function unquoteMessage(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    trimmed.startsWith('"') &&
    trimmed.endsWith('"')
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  }
  return trimmed;
}

function assertionMessageFromLine(line: string): string | null {
  const match =
    /^\s*(?:ERROR|WARNING):\s*Assertion\s+'(.*?)'\s+failed(?::\s*(.*?))?\s+in file\s+.+?,\s*line\s+\d+\s*$/.exec(
      line,
    );
  if (!match) {
    return null;
  }
  const condition = match[1].trim();
  const rawMessage = match[2]?.trim();
  const message = rawMessage ? unquoteMessage(rawMessage) : '';
  return message.length > 0 ? message : `Assertion failed: ${condition}`;
}

/**
 * Readable error text for a failed render: prefer generator assertion messages
 * from OpenSCAD logs, falling back to the worker error message when no
 * assertion line is present.
 */
export function designRuleErrorMessage(error: unknown): string {
  const logs = error instanceof OpenScadWorkerError ? error.logs : [];
  const messages: string[] = [];
  for (const line of splitLogLines(logs)) {
    const message = assertionMessageFromLine(line);
    if (message !== null && !messages.includes(message)) {
      messages.push(message);
    }
  }
  if (messages.length > 0) {
    return messages.join('\n');
  }
  return error instanceof Error ? error.message : String(error);
}

export interface ConfigurationError {
  key: string;
  message: string;
}

export interface RenderErrorState {
  readonly invalid: ConfigurationError | null;
}

export const initialRenderErrorState: RenderErrorState = { invalid: null };

/** Record a failed render for the current configuration key. */
export function recordRenderError(
  state: RenderErrorState,
  key: string,
  error: unknown,
): RenderErrorState {
  const message = designRuleErrorMessage(error);
  if (state.invalid?.key === key && state.invalid.message === message) {
    return state;
  }
  return { invalid: { key, message } };
}

/** A successful render of the current configuration clears any prior failure. */
export function recordRenderSuccess(state: RenderErrorState): RenderErrorState {
  return state.invalid === null ? state : initialRenderErrorState;
}

/** Error text to show when the failed configuration is the current one. */
export function renderErrorMessage(
  state: RenderErrorState,
  key: string,
): string {
  return state.invalid !== null && state.invalid.key === key
    ? state.invalid.message
    : '';
}

/** Download stays disabled until a valid render succeeds after a failure. */
export function isDownloadBlocked(state: RenderErrorState): boolean {
  return state.invalid !== null;
}
