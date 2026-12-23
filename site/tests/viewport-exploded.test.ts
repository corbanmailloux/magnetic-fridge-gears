import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import type { ParameterOverrides, RenderResult } from '../src/lib/openscad/types';
import { renderExplodedModel } from '../src/lib/viewport/exploded';

function exploded3mf(includeHardware: boolean): Uint8Array {
  const hardware = includeHardware
    ? `
        <object id="3" name="OpenSCAD Model 2" type="model">
          <mesh>
            <vertices>
              <vertex x="0" y="0" z="0"/>
              <vertex x="2" y="0" z="0"/>
              <vertex x="0" y="2" z="0"/>
            </vertices>
            <triangles>
              <triangle v1="0" v2="1" v3="2" pid="1" p1="1"/>
            </triangles>
          </mesh>
        </object>`
    : '';
  const items = includeHardware
    ? '<item objectid="2"/><item objectid="3"/>'
    : '<item objectid="2"/>';
  return zipSync({
    '3D/3dmodel.model': strToU8(`<?xml version="1.0" encoding="utf-8"?>
      <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
        <resources>
          <basematerials id="1">
            <base name="Mount" displaycolor="#EA9E33FF"/>
            <base name="Screw" displaycolor="#8C8C93FF"/>
          </basematerials>
          <object id="2" name="OpenSCAD Model 1" type="model">
            <mesh>
              <vertices>
                <vertex x="0" y="0" z="0"/>
                <vertex x="-1" y="0" z="0"/>
                <vertex x="0" y="1" z="0"/>
              </vertices>
              <triangles>
                <triangle v1="0" v2="1" v3="2" pid="1" p1="0"/>
              </triangles>
            </mesh>
          </object>${hardware}
        </resources>
        <build>${items}</build>
      </model>`),
  });
}

function createRenderer(bytesFor: (includeHardware: boolean) => Uint8Array) {
  const calls: Array<{
    part: string;
    overrides: ParameterOverrides;
    options: { lazyUnion?: boolean } | undefined;
  }> = [];
  const renderer = {
    async renderPartToRaw3mf(
      part: string,
      overrides: ParameterOverrides = {},
      options?: { lazyUnion?: boolean },
    ): Promise<RenderResult> {
      calls.push({ part, overrides: { ...overrides }, options });
      return {
        format: '3mf',
        bytes: bytesFor(overrides.show_hardware === true),
        elapsedMs: 60,
        logs: [],
      };
    },
  };
  return { calls, renderer };
}

describe('renderExplodedModel', () => {
  it('renders the lazy-union exploded 3MF with the hardware override and parses it', async () => {
    const { calls, renderer } = createRenderer((includeHardware) => exploded3mf(includeHardware));

    const model = await renderExplodedModel(renderer, false);

    expect(calls).toEqual([
      {
        part: 'assembly_exploded',
        overrides: { show_hardware: false },
        options: { lazyUnion: true },
      },
    ]);
    expect(model.parts).toHaveLength(1);
    expect(model.parts[0].colorHex).toBe('#ea9e33');
  });

  it('includes the hardware objects when hardware is on and omits them when off', async () => {
    const { renderer } = createRenderer((includeHardware) => exploded3mf(includeHardware));

    const withHardware = await renderExplodedModel(renderer, true);
    expect(withHardware.parts.map((part) => part.colorHex)).toEqual(['#ea9e33', '#8c8c93']);

    const withoutHardware = await renderExplodedModel(renderer, false);
    expect(withoutHardware.parts.map((part) => part.colorHex)).toEqual(['#ea9e33']);
  });

  it('passes parameter overrides alongside the show_hardware flag', async () => {
    const { calls, renderer } = createRenderer((includeHardware) => exploded3mf(includeHardware));

    await renderExplodedModel(renderer, true, {
      gear_teeth: 18,
      gear_pattern: 'spiral',
      show_hardware: false,
      crank_enabled: true,
    });

    expect(calls).toEqual([
      {
        part: 'assembly_exploded',
        overrides: {
          gear_teeth: 18,
          gear_pattern: 'spiral',
          show_hardware: true,
          crank_enabled: true,
        },
        options: { lazyUnion: true },
      },
    ]);
  });
});
