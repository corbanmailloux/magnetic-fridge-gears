"""Validate the inlaid face-pattern feature in magnet_gear_generator.scad.

Checks:
  * with crank_enabled=true and no pattern it reproduces the crank-only snapshot
    (Previous Versions/magnet_gear_features.scad) byte-for-byte for every part;
  * with the new defaults (crank_enabled=false, gear_pattern="none") it reproduces the
    base snapshot (Previous Versions/magnet_gear.scad) byte-for-byte;
  * all patterns at defaults: watertight/manifold parts, body + inlays
    reconstruct the exact gear volume, 3MF export has aligned colored faces;
  * depth, rotation, line width, margin, crank on/off, deep crank counterbore,
    other gear sizes, curve_segments variations and randomized combos;
  * expected assertion failures for invalid parameters / part requests.
"""
import sys, os, random, zipfile, xml.etree.ElementTree as ET, hashlib, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import trimesh
from checkmesh import render, check, OSCAD
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAT = os.path.join(ROOT, 'magnet_gear_generator.scad')
FEAT = os.path.join(ROOT, 'Previous Versions', 'magnet_gear_features.scad')
BASE = os.path.join(ROOT, 'Previous Versions', 'magnet_gear.scad')
OUT = os.path.join(HERE, '_work', 'sweep_patterns')
os.makedirs(OUT, exist_ok=True)

PATTERNS = ['spiral', 'radioactive', 'eccentric', 'pinwheel', 'sunburst', 'rosette', 'cog']
TWO_COLOR = {'spiral', 'pinwheel', 'sunburst', 'rosette'}
NS = '{http://schemas.microsoft.com/3dmanufacturing/core/2015/02}'
COL_BODY = '#3D7FB8FF'
COL_P1 = '#F2A65AFF'
COL_P2 = '#F4F1DEFF'

bad = 0; n = 0; expf = 0

def fmt(v):
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, str): return f'"{v}"'
    return v

def render_pat(part, defs, out):
    d = {'part': f'"{part}"'}
    for k, v in defs.items(): d[k] = fmt(v)
    return render(PAT, out, d)

def render_feat(part, defs, out):
    d = {'part': f'"{part}"'}
    for k, v in defs.items(): d[k] = fmt(v)
    return render(FEAT, out, d)

def test(part, defs, tag='', should_fail=False, loose=False, verbose=False):
    global bad, n, expf
    n += 1
    stl = os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl): os.remove(stl)
    errs = render_pat(part, defs, stl)
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf += 1
            if verbose: print('assert-ok:', tag, defs, '->', [e for e in errs if 'Assertion' in e][0][:180])
            return None
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1]); bad += 1; return None
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e[:260] for e in errs if 'ERROR' in e or 'WARN' in e][:1]); bad += 1; return None
    c = check(stl)
    ok = c['vol'] > 0 if loose else (c['watertight'] and c['nonmanifold'] == 0 and c['vol'] > 0)
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} vol={c["vol"]}'); bad += 1; return c
    if verbose: print(f'ok {part} {tag} vol={c["vol"]} bounds={c["bounds"]}')
    return c

def export_3mf(tag, defs, part='gear'):
    out = os.path.join(OUT, f'{tag}.3mf')
    if os.path.exists(out): os.remove(out)
    cmd = [OSCAD, '-o', out, '-D', f'part="{part}"']
    for k, v in defs.items():
        cmd += ['-D', f'{k}={fmt(v)}']
    cmd.append(PAT)
    r = subprocess.run(cmd, capture_output=True, text=True)
    if not os.path.exists(out):
        print('3MF MISSING', tag, part, (r.stdout + r.stderr)[-400:]); globals()['bad'] += 1; return None
    return out

def read_3mf(path):
    z = zipfile.ZipFile(path)
    root = ET.fromstring(z.read('3D/3dmodel.model'))
    bases = [b.get('displaycolor') for b in root.iter(NS + 'base')]
    verts = np.array([[float(v.get('x')), float(v.get('y')), float(v.get('z'))]
                      for v in root.iter(NS + 'vertex')])
    tris = []
    for t in root.iter(NS + 'triangle'):
        tris.append((int(t.get('v1')), int(t.get('v2')), int(t.get('v3')), t.get('p1')))
    E = collections.Counter()
    for a, b, c, p in tris:
        for e in [(a, b), (b, c), (c, a)]: E[tuple(sorted(e))] += 1
    edge_ok = all(v == 2 for v in E.values())
    return bases, verts, tris, edge_ok

def export_3mf_lu(tag, scad, defs, part):
    out = os.path.join(OUT, f'lu_{tag}.3mf')
    if os.path.exists(out): os.remove(out)
    cmd = [OSCAD, '--enable', 'lazy-union', '-o', out, '-D', f'part="{part}"']
    for k, v in defs.items(): cmd += ['-D', f'{k}={fmt(v)}']
    cmd.append(scad)
    r = subprocess.run(cmd, capture_output=True, text=True)
    if not os.path.exists(out):
        print('LU 3MF MISSING', tag, (r.stdout + r.stderr)[-400:]); globals()['bad'] += 1; return None
    return out

def read_3mf_objects(path):
    """Per-object triangles/edges/volume/material (for lazy-union multi-object 3MF)."""
    z = zipfile.ZipFile(path)
    root = ET.fromstring(z.read('3D/3dmodel.model'))
    bases = [b.get('displaycolor') for b in root.iter(NS + 'base')]
    objs = []
    for o in root.iter(NS + 'object'):
        verts = np.array([[float(v.get('x')), float(v.get('y')), float(v.get('z'))]
                          for v in o.iter(NS + 'vertex')])
        tris = [(int(t.get('v1')), int(t.get('v2')), int(t.get('v3')), t.get('p1'))
                for t in o.iter(NS + 'triangle')]
        E = collections.Counter()
        vol = 0.0
        for a, b, c, p in tris:
            for e in [(a, b), (b, c), (c, a)]: E[tuple(sorted(e))] += 1
            A, B, C = verts[a], verts[b], verts[c]
            vol += (A[0] * (B[1] * C[2] - B[2] * C[1])
                    - A[1] * (B[0] * C[2] - B[2] * C[0])
                    + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6.0
        mats = set(p for _, _, _, p in tris)
        objs.append(dict(tris=len(tris), vol=vol, edge_ok=all(v == 2 for v in E.values()),
                         mats=mats, colors={bases[int(m)] for m in mats if m is not None}))
    return bases, objs

def test_lazy_union():
    """GUI lazy-union workflow: each top-level component becomes a separate 3MF object."""
    global n, bad
    print('== lazy-union multi-object 3MF export (GUI Features -> lazy-union)')
    cases = [
        # tag, scad, defs, part, n_objects, expected color hints (None = uncolored), total volume
        ('base_pp', BASE, {}, 'print_plate', 3,
         {'#EA9E33FF', '#C64C42FF', '#3D84C6FF'}, 43771.719),
        ('base_asm', BASE, {'show_hardware': False}, 'assembly', 3,
         {'#3D84C6FF', '#EA9E33FF', '#C64C42FF'}, 43771.719),
        ('feat_pp', FEAT, {}, 'print_plate', 5,
         {'#3D84C6FF', '#EA9E33FF', '#C64C42FF', '#669E5BFF', '#9E70BCFF'}, 45024.400),
        ('feat_pp_nc', FEAT, {'crank_enabled': False}, 'print_plate', 3,
         {'#EA9E33FF', '#C64C42FF', '#3D84C6FF'}, 43771.719),
        ('feat_asm', FEAT, {'show_hardware': False}, 'assembly', 5,
         {'#3D84C6FF', '#EA9E33FF', '#C64C42FF', '#669E5BFF', '#9E70BCFF'}, 45024.400),
        # active generator defaults: crank_enabled=false, gear_pattern="none"
        ('pat_gear_spiral', PAT, {'gear_pattern': 'spiral'}, 'gear', 3,
         {'#3D7FB8FF', '#F2A65AFF', '#F4F1DEFF'}, 37919.883),
        ('pat_gear_radio', PAT, {'gear_pattern': 'radioactive'}, 'gear', 2,
         {'#3D7FB8FF', '#F2A65AFF'}, 37919.883),
        ('pat_gear_none', PAT, {}, 'gear', 1, set(), 37919.883),
        ('pat_pp_spiral', PAT, {'gear_pattern': 'spiral'}, 'print_plate', 5,
         {'#EA9E33FF', '#C64C42FF', '#3D7FB8FF', '#F2A65AFF', '#F4F1DEFF'}, 43773.363),
        ('pat_pp_spiral_crank', PAT, {'gear_pattern': 'spiral', 'crank_enabled': True}, 'print_plate', 7,
         {'#3D7FB8FF', '#F2A65AFF', '#F4F1DEFF', '#EA9E33FF', '#C64C42FF', '#669E5BFF', '#9E70BCFF'}, 45026.433),
        ('pat_asm_spiral', PAT, {'gear_pattern': 'spiral', 'show_hardware': False}, 'assembly', 5,
         {'#3D7FB8FF', '#F2A65AFF', '#F4F1DEFF', '#EA9E33FF', '#C64C42FF'}, 43773.363),
    ]
    for tag, scad, defs, part, n_obj, exp_cols, exp_vol in cases:
        n += 1
        out = export_3mf_lu(tag, scad, defs, part)
        if not out: continue
        bases, objs = read_3mf_objects(out)
        colors = set()
        ok = len(objs) == n_obj
        for o in objs:
            if not o['edge_ok'] or o['tris'] <= 0 or o['vol'] <= 0:
                ok = False
            if exp_cols and len(o['mats']) != 1:
                ok = False
            colors |= o['colors']
        total = sum(o['vol'] for o in objs)
        if exp_cols and colors != exp_cols:
            print('BAD LU colors', tag, colors, 'expected', exp_cols); ok = False
        if abs(total - exp_vol) > 0.05:
            print('BAD LU volume', tag, total, 'expected', exp_vol); ok = False
        if not ok:
            print('BAD LU', tag, 'objects', len(objs), 'expected', n_obj,
                  [(o['tris'], round(o['vol'], 2), o['edge_ok'], o['mats']) for o in objs])
            bad += 1

def check_3mf(tag, defs, pat, part='gear', face_down=False, need_body=True):
    global bad
    out = export_3mf(tag, defs, part)
    if not out: return
    bases, verts, tris, edge_ok = read_3mf(out)
    need_cols = ([COL_BODY] if need_body else []) + [COL_P1] + ([COL_P2] if pat in TWO_COLOR else [])
    ok = edge_ok and all(c in bases for c in need_cols)
    if not ok:
        print('BAD 3MF', tag, part, pat, 'edge_ok', edge_ok, 'bases', bases); bad += 1; return
    if face_down:
        # pattern colors must only sit on the bed face (z = 0)
        pcols = {i for i, b in enumerate(bases) if b in (COL_P1, COL_P2)}
        pz = [verts[vi, 2] for t in tris if t[3] is not None and int(t[3]) in pcols for vi in t[:3]]
        if not pz or max(abs(v) for v in pz) > 1e-4:
            print('BAD 3MF face-down pattern z range', min(pz) if pz else None, max(pz) if pz else None); bad += 1

def conservation(defs, pat, parts=('gear_body', 'gear_pattern_1'), tag='cons'):
    """Render gear + body + pattern slots, verify volumes sum exactly and are watertight."""
    global n, bad
    res = {}
    for p in ('gear',) + tuple(parts):
        c = test(p, {'gear_pattern': pat, **defs}, tag)
        if c is None: return
        res[p] = c
    total = sum(res[p]['vol'] for p in parts)
    if abs(total - res['gear']['vol']) > 0.03:
        print('BAD VOLUME SUM', tag, pat, defs, 'gear', res['gear']['vol'], 'parts', total); bad += 1
    # inlay z range check
    d = defs.get('gear_pattern_depth', 0.8)
    t = defs.get('gear_thickness', 10)
    for p in parts:
        if p.startswith('gear_pattern_'):
            b = res[p]['bounds']
            if abs(b[0][2] - (t - d)) > 0.01 or abs(b[1][2] - t) > 0.01:
                print('BAD INLAY Z', tag, pat, defs, p, b); bad += 1

def test_equivalence():
    global n
    eq = {'curve_segments': 96}  # archived snapshots' tessellation
    print('== equivalence: crank_enabled=true -> crank-only snapshot; defaults -> base snapshot')
    # With the crank explicitly enabled and no pattern, the active generator matches
    # the crank-only snapshot byte-for-byte at the same tessellation for every part
    # except print_plate, which now always flips the gear face down for printing.
    for part in ['gear', 'mount', 'cap', 'crank_handle', 'crank_insert', 'assembly']:
        a = os.path.join(OUT, 'feat_' + part + '.stl')
        b = os.path.join(OUT, 'pat_crank_none_' + part + '.stl')
        # The active assembly gained the dummy screw object; compare without dummy
        # hardware so the printed part geometry is still checked byte-for-byte.
        asm = {'show_hardware': False} if part == 'assembly' else {}
        render_feat(part, {**eq, **asm}, a)
        render_pat(part, {**eq, 'crank_enabled': True, **asm}, b)
        n += 1
        same = os.path.exists(a) and os.path.exists(b) and hashlib.md5(open(a, 'rb').read()).digest() == hashlib.md5(open(b, 'rb').read()).digest()
        if not same:
            print('BAD crank-only equivalence', part); globals()['bad'] += 1
        else:
            print('   identical (crank_enabled=true):', part)
    # With the new defaults (crank_enabled=false, gear_pattern="none"), the active
    # generator matches the archived base model byte-for-byte at the same
    # tessellation for the individual parts; print_plate intentionally places the
    # gear face down for printing.
    for part in ['gear', 'mount', 'cap', 'assembly']:
        a = os.path.join(OUT, 'base_' + part + '.stl')
        b = os.path.join(OUT, 'eq_pat_none_' + part + '.stl')
        # The active assembly gained the dummy screw object; compare without dummy
        # hardware so the printed part geometry is still checked byte-for-byte.
        base_defs = {'part': f'"{part}"', 'curve_segments': 96}
        pat_defs = dict(eq)
        if part == 'assembly':
            base_defs['show_hardware'] = 'false'
            pat_defs['show_hardware'] = False
        render(BASE, a, base_defs); render_pat(part, pat_defs, b)
        n += 1
        same = os.path.exists(a) and os.path.exists(b) and hashlib.md5(open(a, 'rb').read()).digest() == hashlib.md5(open(b, 'rb').read()).digest()
        if not same:
            print('BAD default/base equivalence', part); globals()['bad'] += 1
        else:
            print('   identical (defaults = base):', part)
    # Render the active defaults at the current settings for the comparisons below.
    render_pat('gear', {}, os.path.join(OUT, 'pat_none_gear.stl'))
    render_pat('print_plate', {}, os.path.join(OUT, 'pat_none_print_plate.stl'))
    for part in ['gear', 'print_plate']:
        b = os.path.join(OUT, 'pat_none_' + part + '.stl')
        c = os.path.join(OUT, 'pat_d0_' + part + '.stl')
        render_pat(part, {'gear_pattern': 'spiral', 'gear_pattern_depth': 0}, c)
        n += 1
        same = os.path.exists(b) and os.path.exists(c) and hashlib.md5(open(b, 'rb').read()).digest() == hashlib.md5(open(c, 'rb').read()).digest()
        if not same:
            print('BAD depth-0 equivalence', part); globals()['bad'] += 1
        else:
            print('   identical (depth 0):', part)
    a = os.path.join(OUT, 'pat_none_print_plate.stl')
    b = os.path.join(OUT, 'pat_none_print_plate_body.stl')
    render_pat('print_plate_body', {}, b)
    n += 1
    same = os.path.exists(a) and os.path.exists(b) and hashlib.md5(open(a, 'rb').read()).digest() == hashlib.md5(open(b, 'rb').read()).digest()
    if not same:
        print('BAD print_plate_body equivalence'); globals()['bad'] += 1
    else:
        print('   identical: print_plate_body (no pattern = print_plate)')

def test_defaults():
    print('== pattern defaults: parts, volume conservation, 3MF colors')
    g0 = check(os.path.join(OUT, 'pat_none_gear.stl'))
    p0 = check(os.path.join(OUT, 'pat_none_print_plate.stl'))
    base_vol, base_pp_vol = g0['vol'], p0['vol']
    base_b, base_pp_b = np.array(g0['bounds']), np.array(p0['bounds'])
    for pat in PATTERNS:
        defs = {'gear_pattern': pat}
        cb = test('gear_body', defs, 'default')
        c1 = test('gear_pattern_1', defs, 'default')
        cg = test('gear', defs, 'default')
        parts = ['gear_body', 'gear_pattern_1']
        tot = (cb['vol'] if cb else 0) + (c1['vol'] if c1 else 0)
        if pat in TWO_COLOR:
            c2 = test('gear_pattern_2', defs, 'default')
            parts.append('gear_pattern_2')
            tot += c2['vol'] if c2 else 0
        if cg:
            if abs(cg['vol'] - base_vol) > 0.03:
                print('BAD gear volume', pat, cg['vol'], base_vol); globals()['bad'] += 1
            if np.max(np.abs(np.array(cg['bounds']) - base_b)) > 0.02:
                print('BAD gear bounds', pat, cg['bounds']); globals()['bad'] += 1
            if abs(tot - base_vol) > 0.03:
                print('BAD volume sum', pat, tot, base_vol); globals()['bad'] += 1
        if cb and np.max(np.abs(np.array(cb['bounds']) - base_b)) > 0.02:
            print('BAD body bounds', pat, cb['bounds']); globals()['bad'] += 1
        if c1 and (c1['vol'] <= 0 or c1['bounds'][0][2] < 9.19 or c1['bounds'][1][2] > 10.001):
            print('BAD p1', pat, c1['vol'], c1['bounds']); globals()['bad'] += 1
        if cb and cb['vol'] <= 0:
            print('BAD body vol', pat, cb['vol']); globals()['bad'] += 1
        cpp = test('print_plate', defs, 'default')
        if cpp:
            if abs(cpp['vol'] - base_pp_vol) > 0.05:
                print('BAD print_plate volume', pat, cpp['vol'], base_pp_vol); globals()['bad'] += 1
            if np.max(np.abs(np.array(cpp['bounds']) - base_pp_b)) > 0.02:
                print('BAD print_plate bounds', pat, cpp['bounds']); globals()['bad'] += 1
        cpb = test('print_plate_body', defs, 'default')
        cp1 = test('print_plate_pattern_1', defs, 'default')
        plate_tot = (cpb['vol'] if cpb else 0) + (cp1['vol'] if cp1 else 0)
        if cpb and np.max(np.abs(np.array(cpb['bounds']) - base_pp_b)) > 0.02:
            print('BAD print_plate_body bounds', pat, cpb['bounds']); globals()['bad'] += 1
        if cp1 and (abs(cp1['bounds'][0][2]) > 0.01 or abs(cp1['bounds'][1][2] - 0.8) > 0.01):
            print('BAD print_plate_pattern_1 z', pat, cp1['bounds']); globals()['bad'] += 1
        if pat in TWO_COLOR:
            cp2 = test('print_plate_pattern_2', defs, 'default')
            plate_tot += cp2['vol'] if cp2 else 0
            if cp2 and (abs(cp2['bounds'][0][2]) > 0.01 or abs(cp2['bounds'][1][2] - 0.8) > 0.01):
                print('BAD print_plate_pattern_2 z', pat, cp2['bounds']); globals()['bad'] += 1
        if abs(plate_tot - base_pp_vol) > 0.05:
            print('BAD print_plate volume sum', pat, plate_tot, base_pp_vol); globals()['bad'] += 1
        test('assembly', defs, 'default', loose=True)
        check_3mf(f'gear_{pat}', defs, pat, 'gear')

def test_face_down_3mf():
    print('== print_plate 3MF: gear face down, pattern only on z = 0')
    check_3mf('pp_spiral', {'gear_pattern': 'spiral'}, 'spiral', 'print_plate', face_down=True, need_body=False)

def test_sweeps():
    print('== depth / rotation / width / margin / crank / size sweeps')
    for pat in PATTERNS:
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        for d in [0.6, 1.0, 2.0]:
            conservation({'gear_pattern_depth': d}, pat, parts, f'depth{d}')
    for pat in ['spiral', 'radioactive', 'cog', 'rosette']:
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        for rot in [37, 132, 250]:
            conservation({'gear_pattern_rotation': rot}, pat, parts, f'rot{rot}')
    for pat in PATTERNS:
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        for w in [1.0, 2.4, 3.0]:
            conservation({'gear_pattern_line_width': w}, pat, parts, f'w{w}')
    for pat in ['spiral', 'rosette', 'cog']:
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        for m in [0.4, 1.2]:
            conservation({'gear_pattern_margin': m}, pat, parts, f'm{m}')
    # crank disabled
    for pat in PATTERNS:
        test('gear', {'gear_pattern': pat, 'crank_enabled': False}, 'nocrank')
        test('print_plate', {'gear_pattern': pat, 'crank_enabled': False}, 'nocrank')
    # deep crank counterbore reaching the pattern slab -> keep-out widens
    conservation({'crank_enabled': True, 'crank_counterbore_depth': 8.5, 'gear_pattern_depth': 2.0, 'crank_insert_slot_floor': 5.5},
                 'spiral', ('gear_body', 'gear_pattern_1', 'gear_pattern_2'), 'deep_cbore')
    # other gear sizes: 20 teeth (crank on), 12 teeth (crank off), module 4, thick gear
    for pat in ['spiral', 'cog', 'radioactive']:
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        conservation({'gear_teeth': 20, 'crank_enabled': True}, pat, parts, 't20')
        test('print_plate', {'gear_pattern': pat, 'gear_teeth': 20, 'crank_enabled': True}, 't20')
    for pat in ['spiral', 'sunburst', 'rosette']:
        conservation({'gear_teeth': 12, 'crank_enabled': False}, pat,
                     ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ()), 't12')
        test('print_plate', {'gear_pattern': pat, 'gear_teeth': 12, 'crank_enabled': False}, 't12')
    conservation({'gear_teeth': 20, 'gear_module': 4}, 'spiral', ('gear_body', 'gear_pattern_1', 'gear_pattern_2'), 'm4')
    conservation({'gear_thickness': 12, 'crank_enabled': False, 'gear_pattern_depth': 2.0},
                 'spiral', ('gear_body', 'gear_pattern_1', 'gear_pattern_2'), 'thick')
    for pat in ['spiral', 'radioactive', 'sunburst']:
        for cs in [48, 128]:
            conservation({'curve_segments': cs}, pat,
                         ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ()), f'cs{cs}')

def test_random():
    print('== randomized valid combinations')
    random.seed(21)
    for i in range(10):
        pat = random.choice(PATTERNS)
        teeth = random.choice([15, 20])
        d = {
            'gear_pattern': pat,
            'gear_pattern_depth': round(random.uniform(0.5, 2.0), 2),
            'gear_pattern_line_width': round(random.uniform(1.0, 2.6), 2),
            'gear_pattern_rotation': round(random.uniform(0, 360), 1),
            'gear_pattern_margin': round(random.uniform(0.5, 1.2), 2),
            'curve_segments': random.choice([48, 64, 96]),
            'crank_enabled': random.choice([True, False]),
            'gear_teeth': teeth,
        }
        parts = ('gear_body', 'gear_pattern_1') + (('gear_pattern_2',) if pat in TWO_COLOR else ())
        conservation(d, pat, parts, f'rand{i}')
        test('print_plate', d, f'rand{i}')
        if i < 3:
            check_3mf(f'rand{i}', d, pat, 'gear')

def test_invalid():
    print('== expected assertion failures')
    fails = [
        ('gear', {'gear_pattern': 'bogus'}),
        ('gear', {'gear_pattern': 'bogus', 'gear_pattern_depth': 0}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_depth': -0.1}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_depth': 2.01}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_depth': 2.5}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_line_width': 0.2}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_line_width': 3.2}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_margin': 0}),
        ('gear', {'gear_pattern': 'spiral', 'gear_pattern_margin': 20}),
        ('gear_pattern_1', {'gear_pattern': 'none'}),
        ('gear_pattern_2', {'gear_pattern': 'none'}),
        ('gear_pattern_2', {'gear_pattern': 'spiral', 'gear_pattern_depth': 0}),
        ('gear_pattern_2', {'gear_pattern': 'radioactive'}),
        ('gear_pattern_2', {'gear_pattern': 'cog'}),
        ('print_plate_pattern_1', {'gear_pattern': 'none'}),
        ('print_plate_pattern_2', {'gear_pattern': 'spiral', 'gear_pattern_depth': 0}),
        ('print_plate_pattern_2', {'gear_pattern': 'radioactive'}),
        ('gear', {'gear_pattern': 'spiral', 'gear_teeth': 10, 'crank_enabled': False}),
    ]
    for part, defs in fails:
        test(part, defs, 'fail', should_fail=True, verbose=True)

if __name__ == '__main__':
    test_equivalence()
    test_defaults()
    test_face_down_3mf()
    test_lazy_union()
    test_sweeps()
    test_random()
    test_invalid()
    print('sweep_patterns done: total', n, 'bad', bad, 'expected_assert_fails', expf)
