import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { parseThreeMf } from '../src/lib/viewport/three-mf';

function make3mf(modelXml: string): Uint8Array {
  return zipSync({
    '3D/3dmodel.model': strToU8(modelXml),
    '[Content_Types].xml': strToU8('<Types/>'),
  });
}

const modelHeader = `<?xml version="1.0" encoding="utf-8"?>
  <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter">
    <resources>
      <basematerials id="1">
        <base name="Default" displaycolor="#F9D72CFF"/>
        <base name="Gear" displaycolor="#3D84C6FF"/>
        <base name="Mount" displaycolor="#EA9E33FF"/>
      </basematerials>`;

const modelFooter = `    </resources>
    <build>
      <item objectid="2" partnumber="Part 1"/>
      <item objectid="3" partnumber="Part 2"/>
    </build>
  </model>`;

describe('parseThreeMf', () => {
  it('turns each 3MF object into indexed geometry with its triangle material', () => {
    const xml = `${modelHeader}
      <object id="2" name="OpenSCAD Model 1" type="model" pid="1" pindex="0">
        <mesh>
          <vertices>
            <vertex x="0" y="0" z="0"/>
            <vertex x="10" y="0" z="0"/>
            <vertex x="0" y="20" z="0"/>
            <vertex x="0" y="0" z="5"/>
          </vertices>
          <triangles>
            <triangle v1="0" v2="1" v3="2" pid="1" p1="1"/>
            <triangle v1="0" v2="1" v3="3" pid="1" p1="1"/>
          </triangles>
        </mesh>
      </object>
      <object id="3" name="OpenSCAD Model 2" type="model" pid="1" pindex="2">
        <mesh>
          <vertices>
            <vertex x="1" y="2" z="3"/>
            <vertex x="4" y="5" z="6"/>
            <vertex x="7" y="8" z="9"/>
          </vertices>
          <triangles>
            <triangle v1="0" v2="1" v3="2"/>
          </triangles>
        </mesh>
      </object>
${modelFooter}`;

    const model = parseThreeMf(make3mf(xml));

    expect(model.parts).toHaveLength(2);
    const [gear, mount] = model.parts;

    expect(gear.objectId).toBe('2');
    expect(gear.name).toBe('OpenSCAD Model 1');
    expect(gear.colorHex).toBe('#3d84c6');
    expect(Array.from(gear.positions)).toEqual([0, 0, 0, 10, 0, 0, 0, 20, 0, 0, 0, 5]);
    expect(Array.from(gear.indices)).toEqual([0, 1, 2, 0, 1, 3]);
    expect(gear.bounds.min).toEqual([0, 0, 0]);
    expect(gear.bounds.max).toEqual([10, 20, 5]);

    // No triangle material property: falls back to the object's pid/pindex.
    expect(mount.colorHex).toBe('#ea9e33');
    expect(Array.from(mount.indices)).toEqual([0, 1, 2]);
    expect(model.bounds.min).toEqual([0, 0, 0]);
    expect(model.bounds.max).toEqual([10, 20, 9]);
  });

  it('uses the first base material when an object has no material reference', () => {
    const xml = `${modelHeader}
      <object id="2" name="OpenSCAD Model 1" type="model">
        <mesh>
          <vertices>
            <vertex x="0" y="0" z="0"/>
            <vertex x="1" y="0" z="0"/>
            <vertex x="0" y="1" z="0"/>
          </vertices>
          <triangles>
            <triangle v1="0" v2="1" v3="2"/>
          </triangles>
        </mesh>
      </object>
${modelFooter}`;

    const model = parseThreeMf(make3mf(xml));

    expect(model.parts[0].colorHex).toBe('#f9d72c');
  });

  it('fails clearly when the archive has no model part', () => {
    const bytes = zipSync({ '[Content_Types].xml': strToU8('<Types/>') });
    expect(() => parseThreeMf(bytes)).toThrow(/3D model/i);
  });
});
