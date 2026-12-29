"""Base-model parameter sweep (gear / mount / cap) on magnet_gear_generator.scad
with crank_enabled = false. Verifies that the active generator handles all
base variations (watertight, manifold) and that invalid combos hit assertions."""
import sys, os, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from checkmesh import render, check, REPO_DIR, WORK_DIR

SRC = str(REPO_DIR / 'magnet_gear_generator.scad')
OUT = str(WORK_DIR / 'sweep_base')
os.makedirs(OUT, exist_ok=True)
bad = 0; n = 0; expf = 0

def test(part, defs, tag='', should_fail=False, loose=False):
    global bad, n, expf
    n += 1
    stl = os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl): os.remove(stl)
    dd = {'part': f'"{part}"', 'crank_enabled': 'false', **defs}
    errs = render(SRC, stl, dd)
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf += 1; return
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1]); bad += 1; return
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e[:200] for e in errs if 'ERROR' in e or 'WARN' in e][:1]); bad += 1; return
    c = check(stl)
    ok = c['vol'] > 0 if loose else (c['watertight'] and c['nonmanifold'] == 0 and c['vol'] > 0)
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} vol={c["vol"]}'); bad += 1

if __name__ == '__main__':
    # gear variations
    for t in [10, 12, 15, 20, 25, 40, 60]:
        test('gear', {'gear_teeth': t}, 'gear_teeth')
    for m in [3, 8]:
        test('gear', {'gear_module': m}, 'gear_module')
    for pa in [14.5, 25]:
        test('gear', {'gear_pressure_angle': pa}, 'gear_pressure_angle')
    test('gear', {'gear_thickness': 12}, 'gear_thickness')
    test('gear', {'gear_thickness': 14, 'gear_tip_chamfer': 2, 'screw_length': 18}, 'tip_chamfer')
    test('gear', {'gear_thickness': 14}, 'screw_too_short', should_fail=True)
    test('gear', {'gear_tip_chamfer': 0}, 'tip_chamfer0')
    test('gear', {'gear_teeth': 40, 'gear_pressure_angle': 14.5}, 't40_pa145')
    # mount / cap variations
    for nt in [2, 3, 4, 5, 6, 8]:
        for gap in [5, 10, 15, 20, 22.5, 30, 40, 45, 50, 60]:
            if 360 / nt - gap <= 1: continue
            test('mount', {'center_post_teeth': nt, 'center_post_teeth_gap_angle': gap}, 'teeth')
            test('cap', {'center_post_teeth': nt, 'center_post_teeth_gap_angle': gap}, 'teeth')
    for rot in [0, 15, 22.5, 30, 45, 60]:
        test('mount', {'center_post_teeth_rotation': rot}, 'rot')
        test('cap', {'center_post_teeth_rotation': rot}, 'rot')
    for cl in [0.02, 0.03, 0.05, 0.08, 0.1, 0.3, 0.5]:
        test('cap', {'cap_post_clearance': cl}, 'clear')
    for ch in [0, 0.001, 0.03, 0.069, 0.09, 0.1]:
        test('cap', {'cap_tooth_chamfer': ch}, 'tch')
    for taper in [0, 2, 5, 7, 10, 14]:
        for nt in [2, 3, 4, 6]:
            test('mount', {'center_post_teeth_taper': taper, 'center_post_teeth': nt, 'center_post_teeth_gap_angle': 30}, 'taper')
    for cs in [24, 48, 64, 96, 128]:
        test('mount', {'curve_segments': cs}, 'cs'); test('cap', {'curve_segments': cs}, 'cs')
        test('assembly', {'curve_segments': cs}, 'cs', loose=True)
    for nm in [1, 2, 3, 4, 5, 6]:
        test('mount', {'num_magnets': nm}, 'nm')
        if nm > 1: test('mount', {'num_magnets': nm, 'magnet_start_angle': 0}, 'nm0')
    for md in [8, 9]:
        test('mount', {'magnet_size': 'custom', 'magnet_diameter': md}, 'md')
    test('mount', {'magnet_size': 'custom', 'magnet_thickness': 3, 'magnet_extra_height': 1.0}, 'mt3')
    test('mount', {'magnet_size': 'custom', 'magnet_thickness': 2.9}, 'mt29')
    test('mount', {'magnet_vent_step': 0}, 'vent0')
    test('mount', {'mount_bottom_chamfer': 0, 'mount_top_chamfer': 0}, 'cham0')
    test('mount', {'center_post_screw_head_taper_height': 0}, 'taper0')
    test('cap', {'cap_height': 7, 'cap_outer_diameter': 18}, 'cap_od18')
    test('print_plate', {}, 'plate', loose=False)
    test('print_plate', {'gear_teeth': 20, 'num_magnets': 5}, 'plate_t20')
    # expected assertion failures
    test('gear', {'gear_teeth': 8}, 'tooth_count', should_fail=True)
    test('mount', {'num_magnets': 12}, 'overlap', should_fail=True)
    test('mount', {'center_post_screw_hole_diameter': 7.5}, 'screw', should_fail=True)
    test('mount', {'magnet_size': 'custom', 'magnet_thickness': 5}, 'magthick', should_fail=True)
    test('cap', {'cap_post_clearance': 0.0}, 'clear0', should_fail=True)
    print('sweep_base_features done: total', n, 'bad', bad, 'expected_assert_fails', expf)
