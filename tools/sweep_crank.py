import sys, os, warnings, random, math
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trimesh, numpy as np
from checkmesh import render, check
SRC=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'magnet_gear_generator.scad')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'sweep_crank')
os.makedirs(OUT, exist_ok=True)
bad=0; n=0; expf=0

def test(part, defs, tag='', should_fail=False, verbose=False, loose=False):
    global bad, n, expf
    n+=1
    stl=os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl): os.remove(stl)
    errs=render(SRC, stl, {'part':f'"{part}"', 'crank_enabled':'true', **defs})
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf+=1
            if verbose: print('assert-ok:', tag, defs, '->', [e for e in errs if 'Assertion' in e][0][:200])
            return
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1]); bad+=1; return
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e[:260] for e in errs if 'ERROR' in e or 'WARN' in e][:1]); bad+=1; return
    c=check(stl)
    if loose:
        ok = c['vol']>0
    else:
        ok = c['watertight'] and c['nonmanifold']==0 and c['vol']>0
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} vol={c["vol"]}')
        bad+=1
    elif verbose:
        print(f'ok {part} {tag} vol={c["vol"]}')

if __name__=='__main__':
    # crank disabled reproduces base parts
    test('gear', {'crank_enabled':'false'}, 'off', verbose=True)
    test('print_plate', {'crank_enabled':'false'}, 'off')
    test('assembly', {'crank_enabled':'false'}, 'assembly', loose=True)
    # targeted variations
    tests = [
        ('crank_handle', {'crank_handle_height': 20}), ('crank_insert', {'crank_handle_height': 20}),
        ('crank_handle', {'crank_handle_height': 30}), ('crank_insert', {'crank_handle_height': 30}),
                ('crank_handle', {'crank_handle_grip_scale': 0.9}), ('crank_handle', {'crank_handle_grip_scale': 0.86}), ('crank_handle', {'crank_handle_grip_scale': 1.2}),
        ('crank_handle', {'gear_thickness': 12, 'crank_insert_length': 15.2}), ('crank_insert', {'gear_thickness': 12, 'crank_insert_length': 15.2}),
        ('gear', {'gear_thickness': 12, 'crank_insert_length': 15.2}), ('print_plate', {'gear_thickness': 12, 'crank_insert_length': 15.2}),
                ('crank_handle', {'crank_counterbore_depth': 4.5, 'crank_insert_length': 13.7}), ('crank_insert', {'crank_counterbore_depth': 4.5, 'crank_insert_length': 13.7}),
        ('crank_handle', {'crank_counterbore_depth': 5.5, 'crank_insert_length': 13.7}), ('crank_insert', {'crank_counterbore_depth': 5.5, 'crank_insert_length': 13.7}),
        ('gear', {'crank_counterbore_depth': 5.5}), ('crank_insert', {'crank_axial_clearance': 0.0}),
        ('crank_handle', {'crank_insert_head_diameter': 10.4}), ('crank_insert', {'crank_insert_head_diameter': 10.4}),
        ('gear', {'crank_insert_head_diameter': 10.4}),
        ('crank_handle', {'crank_insert_shaft_diameter': 6.0}), ('crank_insert', {'crank_insert_shaft_diameter': 6.0}),
        ('gear', {'crank_insert_shaft_diameter': 6.0}),
        ('crank_handle', {'crank_shaft_clearance': 0.05}), ('crank_insert', {'crank_shaft_clearance': 0.05}),
        ('crank_handle', {'crank_shaft_clearance': 0.2, 'crank_insert_length': 13.4}), ('crank_insert', {'crank_shaft_clearance': 0.2, 'crank_insert_length': 13.4}),
        ('crank_handle', {'crank_shaft_clearance': 0.3, 'crank_insert_length': 13.65, 'crank_handle_bore_depth': 6.5}), ('crank_insert', {'crank_shaft_clearance': 0.3, 'crank_insert_length': 13.65, 'crank_handle_bore_depth': 6.5}),
        ('crank_handle', {'crank_flat_offset': 2.4}), ('crank_insert', {'crank_flat_offset': 2.4}),
        ('crank_handle', {'crank_flat_offset': 2.0}), ('crank_insert', {'crank_flat_offset': 2.0}),
        ('crank_handle', {'crank_flat_offset': 3.2}), ('crank_insert', {'crank_flat_offset': 3.2}),
        ('crank_handle', {'crank_insert_slot_width': 2.0}), ('crank_insert', {'crank_insert_slot_width': 2.0}),
        ('crank_handle', {'crank_insert_slot_width': 3.0}), ('crank_insert', {'crank_insert_slot_width': 3.0}),
        ('crank_insert', {'crank_insert_slot_floor': 6.5}), ('crank_insert', {'crank_insert_slot_floor': 8.0}), ('crank_insert', {'crank_insert_slot_floor': 9.3}),
        ('crank_handle', {'crank_snap_depth': 0.9}), ('crank_insert', {'crank_snap_depth': 0.9}),
        ('crank_handle', {'crank_snap_depth': 1.3, 'crank_insert_length': 13.7}), ('crank_insert', {'crank_snap_depth': 1.3, 'crank_insert_length': 13.7}),
        ('crank_handle', {'crank_snap_z': 3.2, 'crank_handle_bore_depth': 6.4, 'crank_insert_length': 13.5}), ('crank_insert', {'crank_snap_z': 3.2, 'crank_handle_bore_depth': 6.4, 'crank_insert_length': 13.5}),
        ('crank_handle', {'crank_snap_z': 2.5}), ('crank_insert', {'crank_snap_z': 2.5}),
        ('crank_handle', {'crank_snap_catch_angle': 70, 'crank_snap_release_angle': 25, 'crank_insert_length': 14.0}), ('crank_insert', {'crank_snap_catch_angle': 70, 'crank_snap_release_angle': 25, 'crank_insert_length': 14.0}),
        ('crank_handle', {'crank_snap_catch_angle': 82, 'crank_snap_release_angle': 35}), ('crank_insert', {'crank_snap_catch_angle': 82, 'crank_snap_release_angle': 35}),
        ('crank_handle', {'crank_snap_angle': 25, 'crank_snap_pocket_angle': 40, 'crank_snap_barb_angle': 24}), ('crank_insert', {'crank_snap_angle': 25, 'crank_snap_pocket_angle': 40, 'crank_snap_barb_angle': 24}),
        ('crank_handle', {'crank_snap_pocket_angle': 50, 'crank_snap_barb_angle': 30}), ('crank_insert', {'crank_snap_pocket_angle': 50, 'crank_snap_barb_angle': 30}),
        ('crank_handle', {'crank_snap_pocket_angle': 30, 'crank_snap_barb_angle': 20}), ('crank_insert', {'crank_snap_pocket_angle': 30, 'crank_snap_barb_angle': 20}),
        ('crank_insert', {'crank_insert_length': 14.0}), ('crank_insert', {'crank_insert_length': 16.0}), ('crank_insert', {'crank_insert_length': 13.3}),
        ('crank_insert', {'crank_insert_top_cone_height': 1.0, 'crank_insert_length': 13.6}), ('crank_insert', {'crank_insert_top_cone_height': 0.3}),
        ('crank_insert', {'crank_insert_head_chamfer': 0.8}), ('crank_insert', {'crank_insert_head_chamfer': 0.3}),
        ('crank_handle', {'crank_handle_bore_lead_in': 0.3}), ('crank_handle', {'crank_handle_bore_lead_in': 1.0}),
        ('crank_handle', {'crank_handle_bore_depth': 5.5}), ('crank_handle', {'crank_handle_bore_depth': 8.0}), ('crank_handle', {'crank_handle_bore_depth': 9.5}),
        ('gear', {'crank_hole_edge_distance': 7.25, 'crank_hole_angle': 45}), ('print_plate', {'crank_hole_edge_distance': 7.25, 'crank_hole_angle': 45}),
        ('gear', {'crank_hole_edge_distance': 7.25, 'crank_hole_angle': 0}), ('print_plate', {'crank_hole_edge_distance': 7.25, 'crank_hole_angle': 0}),
        ('gear', {'crank_hole_edge_distance': 8.75, 'crank_counterbore_diameter': 8.0, 'crank_insert_head_diameter': 7.6, 'crank_insert_shaft_diameter': 5.2, 'crank_hole_diameter': 5.8, 'crank_flat_offset': 1.9}), ('crank_insert', {'crank_hole_edge_distance': 8.75, 'crank_counterbore_diameter': 8.0, 'crank_insert_head_diameter': 7.6, 'crank_insert_shaft_diameter': 5.2, 'crank_hole_diameter': 5.8, 'crank_flat_offset': 1.9}),
        ('crank_handle', {'curve_segments': 48}), ('crank_insert', {'curve_segments': 48}), ('crank_handle', {'curve_segments': 128}), ('crank_insert', {'curve_segments': 128}),
        ('crank_handle', {'curve_segments': 24}), ('crank_insert', {'curve_segments': 24}), ('crank_handle', {'curve_segments': 60}), ('crank_insert', {'curve_segments': 60}),
        ('print_plate', {}), ('print_plate', {'crank_handle_grip_scale': 1.2}), ('print_plate', {'num_magnets': 5, 'gear_teeth': 20}),
        ('print_plate', {'crank_enabled':'false', 'gear_teeth': 20}),
        ('assembly', {}, 'assembly', True), ('assembly', {'crank_hole_angle': 45}, 'assembly', True),
    ]
    for part, defs in [('crank_handle', {'crank_handle_height': 16}), ('crank_insert', {'crank_handle_height': 16}), ('gear', {'gear_thickness': 8}), ('crank_insert', {'crank_counterbore_depth': 4.5, 'crank_insert_length': 13.2}), ('crank_insert', {'crank_hole_edge_distance': 10.25, 'crank_counterbore_diameter': 5.5, 'crank_insert_head_diameter': 5.1})]:
        test(part, defs, 'expfail', should_fail=True)
    for t in tests:
        if len(t)==4: test(t[0], t[1], t[2], loose=t[3])
        else: test(t[0], t[1], 'var')
    # randomized valid combos (parts: crank_handle, crank_insert, gear, print_plate)
    random.seed(11)
    okrand=0
    for i in range(30):
        d = {
            'crank_handle_height': round(random.uniform(18, 32), 2),
            'crank_handle_grip_scale': round(random.uniform(0.95, 1.25), 2),
            'gear_thickness': random.choice([10, 11, 12, 13]),
            'crank_insert_head_diameter': round(random.uniform(8.5, 10.2), 2),
            'crank_insert_shaft_diameter': round(random.uniform(6.2, 7.0), 2),
            'crank_shaft_clearance': round(random.uniform(0.06, 0.15), 3),
            'crank_flat_offset': round(random.uniform(2.1, 2.8), 3),
            'crank_insert_slot_width': round(random.uniform(1.8, 2.8), 2),
            'crank_snap_depth': round(random.uniform(0.8, 1.25), 2),
            'crank_snap_z': round(random.uniform(2.7, 3.1), 2),
            'crank_snap_catch_angle': round(random.uniform(68, 84), 1),
            'crank_snap_release_angle': round(random.uniform(20, 34), 1),
            'crank_snap_angle': round(random.uniform(22, 30), 1),
            'crank_snap_pocket_angle': round(random.uniform(30, 50), 1),
            'crank_snap_barb_angle': round(random.uniform(18, 30), 1),
            'curve_segments': random.choice([48, 64, 96]),
        }
        # keep consistent derived constraints
        sr = d['crank_insert_shaft_diameter']/2
        bore_r = sr + d['crank_shaft_clearance']
        mc = math.tan(math.radians(d['crank_snap_catch_angle'])); mr = math.tan(math.radians(d['crank_snap_release_angle']))
        zhi = d['crank_snap_z'] + d['crank_snap_depth']/mr
        d['crank_handle_bore_depth'] = round(max(6.1, zhi + 0.8), 2)
        d['crank_handle_height'] = max(d['crank_handle_height'], d['crank_handle_bore_depth'] + 2.5)
        slot_lim = math.degrees(math.acos(min(1.0, d['crank_insert_slot_width']/2/sr)))
        max_ph = min(d['crank_snap_angle'], slot_lim - d['crank_snap_angle']) - 3.0
        d['crank_snap_pocket_angle'] = round(max(20.0, min(d['crank_snap_pocket_angle'], 2*max_ph)), 1)
        d['crank_snap_barb_angle'] = round(max(8.0, min(d['crank_snap_barb_angle'], d['crank_snap_pocket_angle'] - 6)), 1)
        # grip thickness at the pocket top
        H = d['crank_handle_height']; z_eval = zhi*25.0/H
        tab=[(0.00, 6.2910),(1.00, 6.3132),(2.00, 6.3211),(3.00, 6.3092),(4.00, 6.2671),(5.00, 6.1715),(6.00, 5.9525),(7.00, 5.3421),(8.00, 4.4181),(9.00, 3.8406),(10.00, 3.4846),(11.00, 3.2504),(12.00, 3.0989),(13.00, 3.0176),(14.00, 3.0132),(15.00, 3.1139),(16.00, 3.3518),(17.00, 3.7094),(18.00, 4.1194),(19.00, 4.5206),(20.00, 4.8704),(21.00, 5.1328),(22.00, 5.2673),(23.00, 5.2214),(24.00, 4.9208),(24.50, 4.6410),(25.00, 4.2482)]
        def prof(z):
            xs=[p[0] for p in tab]; ys=[p[1] for p in tab]
            i=min(max(sum(1 for xx in xs if xx<=z)-1,0),len(tab)-2)
            h=xs[i+1]-xs[i]; t=(z-xs[i])/h
            def m(j):
                if j==0: return (ys[1]-ys[0])/(xs[1]-xs[0])
                if j==len(tab)-1: return (ys[-1]-ys[-2])/(xs[-1]-xs[-2])
                h0=xs[j]-xs[j-1]; h1=xs[j+1]-xs[j]; return (h1*(ys[j]-ys[j-1])/h0+h0*(ys[j+1]-ys[j])/h1)/(h0+h1)
            return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h*m(i)+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h*m(i+1)
        R_peak = bore_r + d['crank_snap_depth']
        d['crank_handle_grip_scale'] = round(max(d['crank_handle_grip_scale'], (R_peak + 0.7)/prof(z_eval)), 3)
        ins_asm = 5.0 - 0.3 - 2.0
        peak = d['gear_thickness'] + d['crank_snap_z'] - ins_asm
        dzhi = (R_peak - sr)/mr
        d['crank_insert_length'] = round(max(13.2, peak + dzhi + 0.6 + 0.05), 2)
        dzlo = (R_peak - sr)/mc
        d['crank_insert_slot_floor'] = round(min(5.945, peak - dzlo - 0.8), 2)
        for part in ['crank_handle', 'crank_insert', 'gear']:
            test(part, d, f'rand{i}')
        n += 1
        test('print_plate', d, f'rand{i}')
    print('sweep_crank2 done: total', n, 'bad', bad, 'expected_assert_fails', expf)
