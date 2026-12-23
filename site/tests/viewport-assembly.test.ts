import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { renderAssemblyModel, type AssemblyRenderer } from '../src/lib/viewport/assembly';

const assembly3mf = zipSync({
  '3D/3dmodel.model': strToU8(`<?xml version="1.0" encoding="utf-8"?>
    <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
      <resources>
        <basematerials id="1">
          <base name="Default" displaycolor="#F9D72CFF"/>
          <base name="Gear" displaycolor="#3D84C6FF"/>
        </basematerials>
        <object id="2" name="OpenSCAD Model 1" type="model">
          <mesh>
            <vertices>
              <vertex x="0" y="0" z="0"/>
              <vertex x="1" y="0" z="0"/>
              <vertex x="0" y="1" z="0"/>
            </vertices>
            <triangles>
              <triangle v1="0" v2="1" v3="2" pid="1" p1="1"/>
            </triangles>
          </mesh>
        </object>
      </resources>
      <build><item objectid="2"/></build>
    </model>`),
});

function hardwareAssembly3mf(includeScrew: boolean): Uint8Array {
  const screw = includeScrew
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
  const items = includeScrew
    ? '<item objectid="2"/><item objectid="3"/>'
    : '<item objectid="2"/>';
  return zipSync({
    '3D/3dmodel.model': strToU8(`<?xml version="1.0" encoding="utf-8"?>
      <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
        <resources>
          <basematerials id="1">
            <base name="Mount" displaycolor="#EA9E33FF"/>
            <base name="Screw" displaycolor="#D8D8E5FF"/>
          </basematerials>
          <object id="2" name="OpenSCAD Model 1" type="model">
            <mesh>
              <vertices>
                <vertex x="0" y="0" z="0"/>
                <vertex x="1" y="0" z="0"/>
                <vertex x="0" y="1" z="0"/>
              </vertices>
              <triangles>
                <triangle v1="0" v2="1" v3="2" pid="1" p1="0"/>
              </triangles>
            </mesh>
          </object>${screw}
        </resources>
        <build>${items}</build>
      </model>`),
  });
}

describe('renderAssemblyModel', () => {
  it('renders the lazy-union assembly 3MF with the hardware override and parses it', async () => {
    const calls: Array<{ part: string; overrides: Record<string, unknown>; options: Record<string, unknown> }> = [];
    const renderer: AssemblyRenderer = {
      async renderPartToRaw3mf(part, overrides, options) {
        calls.push({ part, overrides: overrides ?? {}, options: options ?? {} });
        return { bytes: assembly3mf };
      },
    };

    const model = await renderAssemblyModel(renderer, false);

    expect(calls).toEqual([
      {
        part: 'assembly',
        overrides: { show_hardware: false },
        options: { lazyUnion: true },
      },
    ]);
    expect(model.parts).toHaveLength(1);
    expect(model.parts[0].colorHex).toBe('#3d84c6');
  });

  it('includes the screw preview object when hardware is on and omits it when off', async () => {
    const renderer: AssemblyRenderer = {
      async renderPartToRaw3mf(_part, overrides) {
        return { bytes: hardwareAssembly3mf(overrides?.show_hardware === true) };
      },
    };

    const withHardware = await renderAssemblyModel(renderer, true);
    expect(withHardware.parts.map((part) => part.colorHex)).toEqual(['#ea9e33', '#d8d8e5']);
    expect(withHardware.parts[1].objectId).toBe('3');

    const withoutHardware = await renderAssemblyModel(renderer, false);
    expect(withoutHardware.parts.map((part) => part.colorHex)).toEqual(['#ea9e33']);
  });

  it('passes parameter overrides alongside the show_hardware flag', async () => {
    const calls: Array<{ overrides: Record<string, unknown> }> = [];
    const renderer: AssemblyRenderer = {
      async renderPartToRaw3mf(_part, overrides) {
        calls.push({ overrides: { ...overrides } });
        return { bytes: assembly3mf };
      },
    };

    await renderAssemblyModel(renderer, true, {
      gear_teeth: 18,
      gear_pattern: 'spiral',
      show_hardware: false,
      crank_enabled: true,
    });

    expect(calls).toEqual([
      {
        overrides: {
          gear_teeth: 18,
          gear_pattern: 'spiral',
          show_hardware: true,
          crank_enabled: true,
        },
      },
    ]);
  });
});
