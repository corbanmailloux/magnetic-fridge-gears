import sys, os, warnings, random, math
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trimesh, numpy as np
from checkmesh import render, check
SRC=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'magnet_gear_generator.scad')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'sweep_styles')
os.makedirs(OUT, exist_ok=True)
bad=0; n=0; expf=0

def test(part, defs, tag='', should_fail=False, verbose=False, loose=False):
    global bad, n, expf
    n+=1
    stl=os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl): os.remove(stl)
    defs={'crank_enabled': True, **defs}
    dd={k:('true' if v is True else 'false' if v is False else f'"{v}"' if isinstance(v,str) else v) for k,v in defs.items()}
    errs=render(SRC, stl, {'part':f'"{part}"', **dd})
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf+=1
            if verbose: print('assert-ok:', tag, defs, '->', [e for e in errs if 'Assertion' in e][0][:180])
            return
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1]); bad+=1; return
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e[:260] for e in errs if 'ERROR' in e or 'WARN' in e][:1]); bad+=1; return
    c=check(stl)
    ok = c['vol']>0 if loose else (c['watertight'] and c['nonmanifold']==0 and c['vol']>0)
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} vol={c["vol"]}'); bad+=1
    elif verbose:
        print(f'ok {part} {tag} vol={c["vol"]} bounds={c["bounds"]}')

if __name__=='__main__':
    for st in ['original','stubby','hex']:
        for part in ['crank_handle','crank_insert','gear','print_plate']:
            test(part, {'crank_style': st}, st, verbose=(part=='crank_handle'))
        test('assembly', {'crank_style': st}, st, loose=True)
        test('crank_handle', {'crank_style': st, 'crank_enabled':False}, st)
        test('print_plate', {'crank_style': st, 'crank_enabled':False}, st)
    tests = [
        # stubby variations
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_height': 12}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_height': 22}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_neck_diameter': 10.6, 'crank_stubby_cap_diameter': 15, 'crank_stubby_top_diameter': 9}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_neck_diameter': 12.5, 'crank_stubby_cap_diameter': 19, 'crank_stubby_top_diameter': 12}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_cap_diameter': 14.5, 'crank_stubby_neck_diameter': 11.2, 'crank_stubby_top_diameter': 12.5}),
        ('print_plate', {'crank_style':'stubby', 'crank_stubby_cap_diameter': 19}),
        # hex variations
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_across_flats': 16.5}),   # straight prism
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 21, 'crank_hex_top_across_flats': 21, 'crank_hex_height': 20}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 15, 'crank_hex_top_across_flats': 15, 'crank_hex_height': 13}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 19, 'crank_hex_top_across_flats': 13, 'crank_hex_height': 24}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_chamfer': 0, 'crank_hex_bottom_chamfer': 0}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_chamfer': 3.0, 'crank_hex_bottom_chamfer': 1.5}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_chamfer': 5.0}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_rotation': 30}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_rotation': 15}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_rotation': 60}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 14.5, 'crank_hex_top_across_flats': 13.5}),
        ('print_plate', {'crank_style':'hex', 'crank_hex_across_flats': 21, 'crank_hex_top_across_flats': 21}),
        ('crank_handle', {'crank_style':'hex', 'crank_snap_depth': 1.3, 'crank_insert_length': 13.7}),
        ('assembly', {'crank_style':'hex', 'crank_hex_rotation': 30}, 'asm', True),
    ]
    for t in tests:
        if len(t)==4: test(t[0], t[1], t[2], loose=t[3])
        else: test(t[0], t[1], 'var')
    random.seed(5)
    for i in range(8):
        d={'crank_style':'stubby', 'crank_stubby_height': round(random.uniform(12.5, 24), 2),
           'crank_stubby_neck_diameter': round(random.uniform(10.6, 13.0), 2)}
        d['crank_stubby_cap_diameter'] = round(d['crank_stubby_neck_diameter'] + random.uniform(1.5, 6.0), 2)
        d['crank_stubby_top_diameter'] = round(random.uniform(max(3.0, 0.35*d['crank_stubby_cap_diameter']), d['crank_stubby_cap_diameter']-0.8), 2)
        for p in ['crank_handle','print_plate']: test(p, d, f'rand_stubby{i}')
    for i in range(12):
        bot = round(random.uniform(14.5, 22), 2)
        top = round(random.uniform(11.0, bot), 2)
        H = round(random.uniform(12.5, 26), 2)
        ct = round(random.uniform(0, min(3.0, top/2-0.8)), 2)
        cb = round(random.uniform(0, 1.0), 2)
        d={'crank_style':'hex', 'crank_hex_across_flats': bot, 'crank_hex_top_across_flats': top,
           'crank_hex_height': H, 'crank_hex_top_chamfer': ct, 'crank_hex_bottom_chamfer': cb,
           'crank_hex_rotation': random.choice([0, 15, 30, 45])}
        for p in ['crank_handle','print_plate']: test(p, d, f'rand_hex{i}')
    fails = [
        ('crank_handle', {'crank_style':'bogus'}),
        ('crank_handle', {'crank_style':'wheel'}),   # removed style
        ('crank_handle', {'crank_style':'wing'}),    # removed style
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_neck_diameter': 8.0}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_height': 6.5}),
        ('crank_handle', {'crank_style':'stubby', 'crank_stubby_cap_diameter': 12.0, 'crank_stubby_neck_diameter': 11.8}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 10}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_across_flats': 17.0, 'crank_hex_across_flats': 16.5}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_height': 6.5}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_chamfer': 6.6, 'crank_hex_top_across_flats': 14}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_bottom_chamfer': 8.0}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_top_chamfer': 8.0, 'crank_hex_bottom_chamfer': 8.0, 'crank_hex_height': 17}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 13.0, 'crank_hex_top_across_flats': 5.0}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 16.5, 'crank_hex_top_across_flats': 4.0, 'crank_hex_height': 17}),
        ('crank_handle', {'crank_style':'hex', 'crank_hex_across_flats': 0}),
    ]
    for part, defs in fails:
        test(part, defs, 'fail', should_fail=True, verbose=True)
    print('sweep_styles done: total', n, 'bad', bad, 'expected_assert_fails', expf)
