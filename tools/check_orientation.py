"""Check print-plate export orientations and mount magnet cavities.

Verifies that the print-ready exports are oriented for support-free printing:
  * gear is always front-face down in print_plate / print_plate_body, even without a
    pattern, so all back cutaways open upward; pattern layers sit at z = 0..depth;
  * mount stays upright with its magnet pockets actually subtracted (same volume as
    the standalone mount, with three negative cavity shells present in both the
    standalone mount and the print plate);
  * cap is flipped top-down so its cavities open upward;
  * crank handle stands on its bottom face and crank insert lies on its D-flat.
"""
import sys, os, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import trimesh
from checkmesh import render, check

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAT = os.path.join(ROOT, 'magnet_gear_generator.scad')
OUT = os.path.join(HERE, '_work', 'check_orientation')
os.makedirs(OUT, exist_ok=True)

bad = 0
n = 0


def fmt(v):
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, str):
        return f'"{v}"'
    return v


def run(part, defs, tag):
    stl = os.path.join(OUT, f'{tag}.stl')
    if os.path.exists(stl):
        os.remove(stl)
    d = {'part': f'"{part}"'}
    for k, v in defs.items():
        d[k] = fmt(v)
    errs = render(PAT, stl, d)
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e for e in errs if 'ERROR' in e or 'WARN' in e][:1])
        return None
    return stl


def ok(cond, msg):
    global bad, n
    n += 1
    if not cond:
        print('BAD', msg)
        bad += 1
    return cond


def ray_z_hits(stl, x, y):
    """All z coordinates where a vertical line through (x, y) crosses the mesh."""
    m = trimesh.load(stl, process=True)
    inter = trimesh.ray.ray_triangle.RayMeshIntersector(m)
    loc, _, _ = inter.intersects_location(
        ray_origins=[[x, y, -1.0]], ray_directions=[[0.0, 0.0, 1.0]], multiple_hits=True)
    return sorted(float(v) for v in loc[:, 2]) if len(loc) else []


def inside(hits, z):
    return sum(1 for h in hits if h < z) % 2 == 1


def signed_parts(stl):
    return trimesh.load(stl, process=True).split(only_watertight=False)


def magnet_cavities(stl):
    return sorted(round(float(p.volume), 1) for p in signed_parts(stl) if p.volume < -1.0)


def main():
    # --- standalone parts + default plate volumes -----------------------------
    mount = run('mount', {}, 'mount')
    cap = run('cap', {}, 'cap')
    gear = run('gear', {}, 'gear')
    plate = run('print_plate', {}, 'plate_default')
    body = run('print_plate_body', {}, 'plate_body_default')
    if not all([mount, cap, gear, plate, body]):
        return
    cm, cc, cg, cp, cb = [check(f) for f in [mount, cap, gear, plate, body]]
    for name, c in [('mount', cm), ('cap', cc), ('gear', cg), ('print_plate', cp), ('print_plate_body', cb)]:
        ok(c['watertight'] and c['nonmanifold'] == 0, f'{name} watertight/manifold')
    ok(abs(cp['vol'] - (cm['vol'] + cc['vol'] + cg['vol'])) < 0.1,
       f"print_plate volume {cp['vol']} == mount+cap+gear {cm['vol'] + cc['vol'] + cg['vol']:.3f}")
    ok(abs(cb['vol'] - cp['vol']) < 0.05 and np.allclose(cb['bounds'], cp['bounds'], atol=1e-3),
       'print_plate_body matches print_plate (no pattern)')

    # Magnet pockets are really subtracted: three negative-volume cavity shells in
    # both the standalone mount and the mount embedded in the print plate, same
    # pocket volume, and the plate keeps the exact mount volume.
    mc = magnet_cavities(mount)
    pc = magnet_cavities(plate)
    ok(len(mc) == 3 and all(-234 < v < -232 for v in mc),
       f'standalone mount has 3 subtractive magnet cavities: {mc}')
    ok(len(pc) == 3 and pc == mc,
       f'print_plate mount has the same subtractive magnet cavities: {pc} vs {mc}')

    # --- gear orientation in the print plate ----------------------------------
    # Default gear origin x = mount_r + 2*spacing + 2*cap_r + gear_ra = 84 mm;
    # at radial 15 mm the back pocket is void: face-down solid 0..8.3, void 8.3..10.
    gear_x = 17.5 + 2 * 4 + 2 * 8 + 42.5
    cases = [
        ('default', 'plate_default', gear_x),
        ('pattern', 'plate_rosette', gear_x),
        ('crank+pattern', 'plate_crank_rosette', 0.0),
        ('finger holes', 'plate_fingers', gear_x),
    ]
    rendered = {}
    for name, tag, gx in cases:
        defs = {}
        if name == 'pattern':
            defs = {'gear_pattern': 'rosette'}
        elif name == 'crank+pattern':
            defs = {'gear_pattern': 'rosette', 'crank_enabled': True}
        elif name == 'finger holes':
            defs = {'finger_hole_enabled': True, 'finger_hole_count': 3}
        stl = run('print_plate', defs, tag)
        rendered[tag] = stl
        if not stl:
            continue
        c = check(stl)
        ok(c['watertight'] and c['nonmanifold'] == 0, f'{tag} watertight/manifold')
        hits = ray_z_hits(stl, gx + 15.0, 0.13)
        ok(inside(hits, 0.5) and not inside(hits, 9.5),
           f'{tag} gear is front-face down with back pocket open upward (z hits {hits})')
        ok(len(magnet_cavities(stl)) == 3,
           f'{tag} mount magnet cavities still subtracted')

    # --- pattern layers sit on the bed ----------------------------------------
    p1 = run('print_plate_pattern_1', {'gear_pattern': 'rosette'}, 'plate_rosette_p1')
    if p1:
        c = check(p1)
        ok(abs(c['bounds'][0][2]) < 1e-3 and abs(c['bounds'][1][2] - 0.8) < 1e-3,
           f'pattern layer on bed (z {c["bounds"][0][2]}..{c["bounds"][1][2]})')

    # --- cap flipped top-down (solid roof at bed, opening upward) --------------
    cap_x = 17.5 + 4 + 8  # mount_r + spacing + cap_r = 29.5
    hits = ray_z_hits(plate, cap_x + 0.11, 0.13)
    ok(inside(hits, 0.5) and not inside(hits, 3.0),
       f'print_plate cap flipped top-down (z hits {hits})')

    # --- crank handle and insert on the bed -----------------------------------
    cp_stl = rendered.get('plate_crank_rosette')
    if cp_stl:
        parts = signed_parts(cp_stl)
        handle = [p for p in parts if 1500 < p.volume < 1700]
        insert = [p for p in parts if 350 < p.volume < 450]
        ok(len(handle) == 1 and abs(handle[0].bounds[0][2]) < 1e-3
           and abs(handle[0].bounds[1][2] - 25.0) < 0.1,
           f'crank handle standing on bed (bounds {handle[0].bounds.tolist() if handle else None})')
        ok(len(insert) == 1 and insert[0].bounds[0][2] > -0.05,
           f'crank insert lying on bed (bounds {insert[0].bounds.tolist() if insert else None})')

    print('check_orientation done: total', n, 'bad', bad)


if __name__ == '__main__':
    main()
