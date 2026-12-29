"""Mount base and center post variant sweep.

Covers the 2 x 3 combinations of magnet_mount_style (enclosed / press_in) and
center_post_style (screwed / clip / solid) for the printable parts and preview
outputs, including the open-top press-in magnet holes, the clip post without a
cap or screw, the solid glue-on post without screw cuts, and invalid inputs
that must stop with assertions.
"""
import os
import sys
import warnings

warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from checkmesh import render, check, REPO_DIR, WORK_DIR

SRC = str(REPO_DIR / 'magnet_gear_generator.scad')
OUT = str(WORK_DIR / 'sweep_mount_variants')
os.makedirs(OUT, exist_ok=True)
bad = 0
n = 0
expf = 0


def fmt(v):
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, str):
        return f'"{v}"'
    return v


def test(part, defs, tag='', should_fail=False, loose=False):
    global bad, n, expf
    n += 1
    stl = os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl):
        os.remove(stl)
    dd = {'part': f'"{part}"', **{k: fmt(v) for k, v in defs.items()}}
    errs = render(SRC, stl, dd)
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf += 1
            return
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1])
        bad += 1
        return
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs,
              [e[:200] for e in errs if 'ERROR' in e or 'WARNING' in e][:1])
        bad += 1
        return
    c = check(stl)
    ok = c['vol'] > 0 if loose else (
        c['watertight'] and c['nonmanifold'] == 0 and c['vol'] > 0)
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} '
              f'vol={c["vol"]} mode={c["mode"]}')
        bad += 1
    return c


if __name__ == '__main__':
    for post in ['screwed', 'clip', 'solid']:
        for mag in ['enclosed', 'press_in']:
            defs = {'center_post_style': post, 'magnet_mount_style': mag}
            tag = f'{post}-{mag}'
            cm = test('mount', defs, tag)
            cg = test('gear', defs, tag)
            cc = test('cap', defs, tag) if post != 'clip' else None
            test('assembly', defs, tag, loose=True)
            test('assembly_section', defs, tag, loose=True)
            test('assembly_exploded', defs, tag, loose=True)
            cp = test('print_plate', defs, tag)
            body = test('print_plate_body', defs, tag)
            if cm and cg and cp and body:
                expected = cm['vol'] + cg['vol'] + (cc['vol'] if cc else 0.0)
                if abs(cp['vol'] - expected) > 0.2:
                    print(f'BAD {tag} print plate volume {cp["vol"]} != parts {expected:.3f}')
                    bad += 1
                if abs(cp['vol'] - body['vol']) > 0.2:
                    print(f'BAD {tag} print_plate_body volume differs from print_plate')
                    bad += 1

    # press-in variants: old-style 4 mm base with 10x3 magnets, vent slots off,
    # custom magnet sizes and extra magnet count
    test('mount', {'magnet_mount_style': 'press_in', 'center_post_style': 'clip',
                   'mount_thickness': 4, 'magnet_size': '10x3'}, 'press-in-clip-4mm-10x3')
    test('print_plate', {'magnet_mount_style': 'press_in', 'center_post_style': 'clip',
                         'mount_thickness': 4, 'magnet_size': '10x3'},
         'press-in-clip-4mm-10x3', loose=False)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_vent_slots': False}, 'press-in-no-vents')
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_retention_roof': False},
         'press-in-no-roof')
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_vent_slots': False,
                   'press_in_retention_roof': False}, 'press-in-plain')
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_vent_slot_length': 1.0,
                   'press_in_vent_slot_width': 0.8, 'press_in_vent_hole_diameter': 0.8}, 'press-in-vents-custom')
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_overhang': 0.6,
                   'press_in_roof_clearance': 0.25, 'press_in_roof_tip_thickness': 0.1}, 'press-in-roof-custom')
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_clearance': 0.4,
                   'mount_thickness': 4, 'magnet_size': '10x3', 'center_post_style': 'clip'},
         'press-in-roof-dynamic-4mm')
    test('mount', {'magnet_mount_style': 'press_in', 'num_magnets': 5,
                   'magnet_size': '8x2'}, 'press-in-5-magnets')

    # clip variants: slot / barb parameter changes, solid post without screw cuts
    for slot in [0.8, 1.5, 2.5]:
        for depth in [0.5, 0.7, 1.0]:
            test('mount', {'center_post_style': 'clip', 'center_post_slot_width': slot,
                           'clip_barb_depth': depth}, f'clip-{slot}-{depth}')
    test('mount', {'center_post_style': 'clip', 'clip_gear_clearance': 0.3,
                   'clip_barb_angle': 60, 'clip_barb_catch_height': 0.4,
                   'clip_barb_lead_in_height': 1.5}, 'clip-params')
    test('mount', {'center_post_style': 'clip', 'curve_segments': 64}, 'clip-cs64')
    test('cap', {'center_post_style': 'solid'}, 'solid-cap')
    test('mount', {'center_post_style': 'solid', 'center_post_screw_head_depth': 0}, 'solid-no-screw')

    # combinations with optional gear features
    test('print_plate', {'center_post_style': 'clip', 'magnet_mount_style': 'press_in',
                         'crank_enabled': True, 'gear_pattern': 'rosette',
                         'finger_hole_enabled': True}, 'clip-press-in-features')
    test('print_plate', {'center_post_style': 'solid', 'magnet_mount_style': 'press_in',
                         'crank_enabled': True}, 'solid-press-in-crank')

    # expected assertion failures
    test('cap', {'center_post_style': 'clip'}, 'cap-with-clip', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'mount_thickness': 2.5},
         'press-in-too-shallow', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_vent_slot_length': -1},
         'press-in-vents-negative', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_overhang': 5.0},
         'press-in-roof-too-wide', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_tip_thickness': 0},
         'press-in-roof-zero-tip', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_clearance': 0.1},
         'press-in-roof-too-tight', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_clearance': 3.0},
         'press-in-roof-leaves-no-thickness', should_fail=True)
    test('mount', {'magnet_mount_style': 'press_in', 'press_in_roof_tip_thickness': 3.0},
         'press-in-roof-tip-too-thick', should_fail=True)
    test('mount', {'center_post_style': 'clip', 'clip_barb_depth': 0.1},
         'clip-barb-too-shallow', should_fail=True)
    test('mount', {'center_post_style': 'clip', 'center_post_slot_width': 7.5},
         'clip-slot-too-wide', should_fail=True)
    test('mount', {'magnet_mount_style': 'bogus'}, 'bad-magnet-style', should_fail=True)
    test('mount', {'center_post_style': 'bogus'}, 'bad-post-style', should_fail=True)
    test('mount', {'center_post_style': 'clip', 'clip_barb_angle': 0},
         'clip-zero-angle', should_fail=True)

    # --- geometry checks for the redesigned press-in mount -------------------
    # Print orientation: mount top face z = mount_thickness (5.5), bottom z = 0.
    # The +Y magnet is centered at (0, 10.738); the retention roof is on the
    # inner side (smaller y), and the vent slot/hole is on the outer edge
    # (larger y). The old inward slot cut the web next to the screw pocket.
    stl = os.path.join(OUT, 'press_in_geometry.stl')
    if os.path.exists(stl):
        os.remove(stl)
    errs = render(SRC, stl, {'part': '"mount"', 'magnet_mount_style': '"press_in"'})
    if os.path.exists(stl):
        import trimesh
        import numpy as np
        m = trimesh.load(stl, process=True)
        top = 5.5

        def solid(x, y, z_local):
            return bool(m.contains([[x, y, top + z_local]])[0])

        checks = [
            ('roof material over inner edge', solid(0, 6.0, -0.2)),
            ('dynamic roof fills most of depth', solid(0, 6.0, -1.5)),
            ('open below the deep roof', not solid(0, 6.0, -2.4)),
            ('roof reaches near seated magnet top', solid(0, 5.85, -2.1)),
            ('web next to screw pocket intact', solid(0, 4.8, -2.5)),
            ('outer vent hole open near rim', not solid(0, 16.5, -2.5)),
            ('magnet hole open in center', not solid(0, 10.738, -2.5)),
        ]
        for label, ok in checks:
            n += 1
            if not ok:
                print('BAD press-in geometry:', label)
                bad += 1
    else:
        print('MISSING press-in geometry render', errs[:1])
        bad += 1

    print('sweep_mount_variants done: total', n, 'bad', bad, 'expected_assert_fails', expf)
    sys.exit(1 if bad else 0)
