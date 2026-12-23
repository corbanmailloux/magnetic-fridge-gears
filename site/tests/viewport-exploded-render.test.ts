import { afterEach, describe, expect, it, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { PreviewRenderScheduler } from '../src/lib/render/preview-scheduler';
import { explodedRenderTarget } from '../src/lib/render/targets';
import type { ParameterOverrides, RenderResult } from '../src/lib/openscad/types';
import { renderExplodedModel } from '../src/lib/viewport/exploded';

const explodedModel3mf = zipSync({
  '3D/3dmodel.model': strToU8(`<?xml version="1.0" encoding="utf-8"?>
    <model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
      <resources>
        <basematerials id="1">
          <base name="Mount" displaycolor="#EA9E33FF"/>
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
        </object>
      </resources>
      <build><item objectid="2"/></build>
    </model>`),
});

describe('exploded view two-tier preview rendering', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders reduced detail then full detail at the requested exploded part', async () => {
    vi.useFakeTimers();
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
        return { format: '3mf', bytes: explodedModel3mf, elapsedMs: 40, logs: [] };
      },
    };
    const starts: string[] = [];
    let models = 0;
    const scheduler = new PreviewRenderScheduler<unknown>({
      render: (job) =>
        renderExplodedModel(renderer, job.overrides.show_hardware === true, job.overrides),
      onRenderStart: (info) => starts.push(info.quality),
      onModel: () => {
        models += 1;
      },
    });

    scheduler.request(explodedRenderTarget(true, { gear_teeth: 18, curve_segments: 64 }));

    await vi.advanceTimersByTimeAsync(20);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      part: 'assembly_exploded',
      overrides: { gear_teeth: 18, show_hardware: true, curve_segments: 32 },
      options: { lazyUnion: true },
    });

    await vi.advanceTimersByTimeAsync(400);
    expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({
      part: 'assembly_exploded',
      overrides: { gear_teeth: 18, show_hardware: true, curve_segments: 64 },
      options: { lazyUnion: true },
    });
    expect(starts).toEqual(['reduced', 'full']);
    expect(models).toBe(2);

    scheduler.dispose();
  });
});
