import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { inspectRaw3mf } from '../src/lib/openscad/inspect3mf';

function make3mf(modelXml: string): Uint8Array {
  return zipSync({
    '3D/3dmodel.model': strToU8(modelXml),
    '[Content_Types].xml': strToU8('<Types/>'),
  });
}

describe('inspectRaw3mf', () => {
  it('lists top-level objects and build items from OpenSCAD raw output', () => {
    const xml = `<?xml version="1.0" encoding="utf-8"?>
      <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter">
        <resources>
          <basematerials id="1">
            <base name="Default" displaycolor="#F9D72CFF"/>
          </basematerials>
          <object id="2" name="OpenSCAD Model 1" type="model" pid="1" pindex="0">
            <mesh><vertices/><triangles/></mesh>
          </object>
          <object id="3" name="OpenSCAD Model 2" type="model" pid="1" pindex="0">
            <mesh><vertices/><triangles/></mesh>
          </object>
          <object id="4" name="OpenSCAD Model 3" type="model" pid="1" pindex="0">
            <mesh><vertices/><triangles/></mesh>
          </object>
        </resources>
        <build>
          <item objectid="2" partnumber="Part 1"/>
          <item objectid="3" partnumber="Part 2"/>
          <item objectid="4" partnumber="Part 3"/>
        </build>
      </model>`;

    expect(inspectRaw3mf(make3mf(xml))).toEqual({
      modelPath: '3D/3dmodel.model',
      objects: [
        { id: '2', name: 'OpenSCAD Model 1', type: 'model' },
        { id: '3', name: 'OpenSCAD Model 2', type: 'model' },
        { id: '4', name: 'OpenSCAD Model 3', type: 'model' },
      ],
      buildItems: [
        { objectId: '2', partNumber: 'Part 1' },
        { objectId: '3', partNumber: 'Part 2' },
        { objectId: '4', partNumber: 'Part 3' },
      ],
    });
  });

  it('fails clearly when the archive has no model part', () => {
    const bytes = zipSync({ '[Content_Types].xml': strToU8('<Types/>') });
    expect(() => inspectRaw3mf(bytes)).toThrow(/3D model/i);
  });
});
