import { describe, expect, it } from 'vitest';
import { OpenScadWorkerError } from '../src/lib/openscad/client';
import {
  designRuleErrorMessage,
  initialRenderErrorState,
  isDownloadBlocked,
  recordRenderError,
  recordRenderSuccess,
  renderErrorMessage,
} from '../src/lib/render/render-errors';

describe('designRuleErrorMessage', () => {
  it('extracts the generator message from an OpenSCAD assertion log line', () => {
    const error = new OpenScadWorkerError('OpenSCAD exited with code 1', [
      "ERROR: Assertion '((gear_teeth >= 6) && (floor(gear_teeth) == gear_teeth))' failed: \"gear_teeth must be a whole number >= 6\" in file magnet_gear_generator.scad, line 519",
      "TRACE: called by 'assert' in file magnet_gear_generator.scad, line 519",
      'ERROR: Current top level object is empty.',
    ]);

    expect(designRuleErrorMessage(error)).toBe(
      'gear_teeth must be a whole number >= 6',
    );
  });

  it('collects distinct messages from multiple assertion lines, including multiline log entries', () => {
    const error = new OpenScadWorkerError('OpenSCAD exited with code 1', [
      [
        "ERROR: Assertion 'a > 0' failed: \"first rule failed\" in file magnet_gear_generator.scad, line 12",
        "TRACE: called by 'assert' in file magnet_gear_generator.scad, line 12",
        "ERROR: Assertion 'b > 0' failed: \"second rule failed\" in file magnet_gear_generator.scad, line 24",
      ].join('\n'),
      "ERROR: Assertion 'a > 0' failed: \"first rule failed\" in file magnet_gear_generator.scad, line 12",
      'ERROR: Current top level object is empty.',
    ]);

    expect(designRuleErrorMessage(error)).toBe(
      'first rule failed\nsecond rule failed',
    );
  });

  it('falls back to the assertion condition when no message is supplied', () => {
    const error = new OpenScadWorkerError('OpenSCAD exited with code 1', [
      "ERROR: Assertion 'mount_diameter > 0' failed in file magnet_gear_generator.scad, line 445",
    ]);

    expect(designRuleErrorMessage(error)).toBe(
      'Assertion failed: mount_diameter > 0',
    );
  });

  it('falls back to the worker error message when logs have no assertion', () => {
    const error = new OpenScadWorkerError('OpenSCAD exited with code 1', [
      'ERROR: Parser error: syntax error',
      'WARNING: something ignored',
    ]);

    expect(designRuleErrorMessage(error)).toBe('OpenSCAD exited with code 1');
  });

  it('falls back to the error message when logs are empty or the error is not a worker error', () => {
    expect(
      designRuleErrorMessage(new OpenScadWorkerError('OpenSCAD worker failed', [])),
    ).toBe('OpenSCAD worker failed');
    expect(designRuleErrorMessage(new Error('Network error'))).toBe(
      'Network error',
    );
    expect(designRuleErrorMessage('plain failure')).toBe('plain failure');
  });
});

describe('render error state', () => {
  const assertionError = new OpenScadWorkerError(
    'OpenSCAD exited with code 1',
    [
      "ERROR: Assertion 'crank_active' failed: \"crank_snap_depth must be positive\" in file magnet_gear_generator.scad, line 586",
    ],
  );

  it('starts without an error and allows download', () => {
    expect(renderErrorMessage(initialRenderErrorState, 'config-a')).toBe('');
    expect(isDownloadBlocked(initialRenderErrorState)).toBe(false);
  });

  it('records a failed configuration with its readable message and blocks download', () => {
    const state = recordRenderError(
      initialRenderErrorState,
      'config-a',
      assertionError,
    );

    expect(renderErrorMessage(state, 'config-a')).toBe(
      'crank_snap_depth must be positive',
    );
    expect(renderErrorMessage(state, 'config-b')).toBe('');
    expect(isDownloadBlocked(state)).toBe(true);
  });

  it('replaces an earlier error with the latest failed configuration', () => {
    const first = recordRenderError(
      initialRenderErrorState,
      'config-a',
      assertionError,
    );
    const second = recordRenderError(
      first,
      'config-b',
      new OpenScadWorkerError('OpenSCAD exited with code 1', [
        "ERROR: Assertion 'gear_teeth >= 6' failed: \"gear_teeth must be a whole number >= 6\" in file magnet_gear_generator.scad, line 519",
      ]),
    );

    expect(renderErrorMessage(second, 'config-a')).toBe('');
    expect(renderErrorMessage(second, 'config-b')).toBe(
      'gear_teeth must be a whole number >= 6',
    );
    expect(isDownloadBlocked(second)).toBe(true);
  });

  it('clears the error and unblocks download after a successful render', () => {
    const failed = recordRenderError(
      initialRenderErrorState,
      'config-a',
      assertionError,
    );
    const recovered = recordRenderSuccess(failed);

    expect(renderErrorMessage(recovered, 'config-a')).toBe('');
    expect(isDownloadBlocked(recovered)).toBe(false);
  });
});
