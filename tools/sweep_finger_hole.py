"""Validate the finger hole feature in magnet_gear_generator.scad.

Checks:
  * with finger_hole_enabled=false (default) the base outputs gear/mount/cap are
    byte-identical to Previous Versions/magnet_gear.scad, and with crank_enabled=true
    the gear is byte-identical to Previous Versions/magnet_gear_features.scad (the print
    plate now lays the gear face down for printing in both versions);
  * finger hole defaults: watertight/manifold, unchanged bounds, removed volume
    matches the integrated chamfered-hole volume (including the overlap with the
    gear back pocket);
  * diameter / count / radius / angle / chamfer / thickness / tooth-count variations,
    evenly spaced multiple holes, crank + finger hole combinations, curve_segments
    variations;
  * all face patterns with the finger hole enabled (and multi-hole patterns): body +
    inlay volume conservation, inlays clipped outside every finger keepout circle,
    patterns on the print plate;
  * randomized valid combinations and expected assertion failures.
"""
import sys, os, math, random, hashlib, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import trimesh
from checkmesh import render, check

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAT = os.path.join(ROOT, 'magnet_gear_generator.scad')
BASE = os.path.join(ROOT, 'Previous Versions', 'magnet_gear.scad')
FEAT = os.path.join(ROOT, 'Previous Versions', 'magnet_gear_features.scad')
OUT = os.path.join(HERE, '_work', 'sweep_finger_hole')
os.makedirs(OUT, exist_ok=True)

PATTERNS = ['spiral', 'radioactive', 'eccentric', 'pinwheel', 'sunburst', 'rosette', 'cog']
TWO_COLOR = {'spiral', 'pinwheel', 'sunburst', 'rosette'}

bad = 0
n = 0
expf = 0


def fmt(v):
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, str):
        return f'"{v}"'
    return v


def render_pat(part, defs, out):
    d = {'part': f'"{part}"'}
    for k, v in defs.items():
        d[k] = fmt(v)
    return render(PAT, out, d)


def test(part, defs, tag='', should_fail=False, loose=False, verbose=False):
    global bad, n, expf
    n += 1
    stl = os.path.join(OUT, f'sw_{n}.stl')
    if os.path.exists(stl):
        os.remove(stl)
    errs = render_pat(part, defs, stl)
    if should_fail:
        if not os.path.exists(stl) and any('Assertion' in e for e in errs):
            expf += 1
            if verbose:
                print('assert-ok:', tag, defs, '->', [e for e in errs if 'Assertion' in e][0][:180])
            return None
        print('EXPECTED ASSERT FAIL but did not:', tag, part, defs, errs[:1])
        bad += 1
        return None
    if not os.path.exists(stl):
        print('MISSING', tag, part, defs, [e[:260] for e in errs if 'ERROR' in e or 'WARN' in e][:1])
        bad += 1
        return None
    c = check(stl)
    ok = c['vol'] > 0 if loose else (c['watertight'] and c['nonmanifold'] == 0 and c['vol'] > 0)
    if not ok:
        print(f'BAD {part} {tag} {defs} wt={c["watertight"]} nonman={c["nonmanifold"]} vol={c["vol"]}')
        bad += 1
        return c
    if verbose:
        print(f'ok {part} {tag} vol={c["vol"]} bounds={c["bounds"]}')
    return c


def sha(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def render_hash(scad, part, defs, tag):
    stl = os.path.join(OUT, f'eq_{tag}_{part}.stl')
    if os.path.exists(stl):
        os.remove(stl)
    d = {'part': f'"{part}"'}
    for k, v in defs.items():
        d[k] = fmt(v)
    errs = render(scad, stl, d)
    if not os.path.exists(stl):
        print('EQ MISSING', tag, part, errs[:1])
        return None
    return sha(stl)


def check_equivalence():
    global bad, n
    # Pin the tessellation to the archived snapshots' 96 segments so this checks the
    # feature defaults (crank/pattern/finger hole off) independently of curve_segments.
    eq = {'curve_segments': 96}
    print('== equivalence with archived snapshots (finger_hole_enabled=false)')
    for part in ['gear', 'mount', 'cap']:
        n += 1
        a = render_hash(PAT, part, eq, 'gen_base')
        b = render_hash(BASE, part, {}, 'snap_base')
        if a is None or b is None or a != b:
            print('NOT IDENTICAL base', part)
            bad += 1
        else:
            print('identical base', part)
    for part in ['gear']:
        n += 1
        a = render_hash(PAT, part, {**eq, 'crank_enabled': True}, 'gen_crank')
        b = render_hash(FEAT, part, {}, 'snap_crank')
        if a is None or b is None or a != b:
            print('NOT IDENTICAL crank', part)
            bad += 1
        else:
            print('identical crank', part)


# ---- expected removed volume -------------------------------------------------
def _lens_area(R, r, d):
    """Area of intersection of circles of radii R and r with centers d apart."""
    if d >= R + r:
        return 0.0
    if d <= abs(R - r):
        return math.pi * min(R, r) ** 2
    a1 = math.acos((d * d + R * R - r * r) / (2 * d * R))
    a2 = math.acos((d * d + r * r - R * R) / (2 * d * r))
    return (R * R * a1 + r * r * a2
            - 0.5 * math.sqrt((-d + R + r) * (d + R - r) * (d - R + r) * (d + R + r)))


def expected_removed_volume(R, r, c, t, pocket_r=18.0, pocket_depth=1.7, samples=400, count=1):
    """Integrate one chamfered hole cross-section minus the back-pocket overlap; multiply by count (disjoint holes)."""
    def hole_r(z):
        if z < c:
            return r + c - z
        if z > t - c:
            return r + (z - (t - c))
        return r

    br = sorted(set([0.0, t, min(max(c, 0.0), t), min(max(t - c, 0.0), t),
                     min(max(pocket_depth, 0.0), t)]))
    total = 0.0
    for a, b in zip(br[:-1], br[1:]):
        if b - a < 1e-12:
            continue
        dz = (b - a) / samples
        for i in range(samples):
            z = a + (i + 0.5) * dz
            rr = hole_r(z)
            area = math.pi * rr * rr
            if z < pocket_depth:
                area -= _lens_area(pocket_r, rr, R)
            total += area * dz
    return count * total


def volume_check(tag, defs, expected_params, tol_frac=0.008, tol_abs=4.0):
    """Compare gear(no finger) - gear(finger) with the integrated hole volume."""
    global bad, n
    base = test('gear', defs, f'{tag} baseline')
    fing_defs = dict(defs)
    fing_defs['finger_hole_enabled'] = True
    fing = test('gear', fing_defs, f'{tag} finger')
    if base is None or fing is None:
        return None
    removed = base['vol'] - fing['vol']
    exp = expected_removed_volume(**expected_params)
    tol = max(tol_abs, tol_frac * exp)
    ok = abs(removed - exp) <= tol
    if not ok:
        print(f'BAD VOLUME {tag}: removed={removed:.3f} expected={exp:.3f} tol={tol:.3f}')
        bad += 1
    else:
        print(f'volume ok {tag}: removed={removed:.3f} expected={exp:.3f}')
    b0 = np.array(base['bounds'])
    b1 = np.array(fing['bounds'])
    if not np.allclose(b0, b1, atol=2e-3):
        print(f'BAD BOUNDS {tag}: base={b0.tolist()} finger={b1.tolist()}')
        bad += 1
    return removed


def _pattern_case(pat, count, extra=None):
    """Render body/layers/gear for one pattern, check volume conservation and keepout."""
    global bad
    defs = {'finger_hole_enabled': True, 'gear_pattern': pat}
    if count != 1:
        defs['finger_hole_count'] = count
    if extra:
        defs.update(extra)
    suffix = f' count {count}' if count != 1 else ''
    body = test('gear_body', defs, f'{pat}{suffix} body')
    p1 = test('gear_pattern_1', defs, f'{pat}{suffix} p1')
    layer_stls = [os.path.join(OUT, f'sw_{n}.stl')]
    layers = [p1]
    if pat in TWO_COLOR:
        layers.append(test('gear_pattern_2', defs, f'{pat}{suffix} p2'))
        layer_stls.append(os.path.join(OUT, f'sw_{n}.stl'))
    gear = test('gear', defs, f'{pat}{suffix} gear')
    if any(c is None for c in [body, gear] + layers):
        return
    total = body['vol'] + sum(c['vol'] for c in layers)
    if abs(total - gear['vol']) > 0.5:
        print(f'BAD PATTERN VOLUME {pat}{suffix}: body+layers={total:.3f} gear={gear["vol"]:.3f}')
        bad += 1
    # Every inlay vertex must stay outside every finger hole's keepout circle.
    angle = defs.get('finger_hole_angle', 90)
    gear_rf = (defs.get('gear_module', 5) * defs.get('gear_teeth', 15) / 2
               - defs.get('gear_dedendum', 1.25) * defs.get('gear_module', 5))
    R = gear_rf - defs.get('finger_hole_edge_distance', 10.25)
    margin = defs.get('gear_pattern_margin', 0.8)
    keepout = (defs.get('finger_hole_diameter', 15) / 2
               + defs.get('finger_hole_chamfer', 1.5) + margin)
    min_keep = keepout * math.cos(math.pi / 128) - 0.02
    centers = [(R * math.cos(math.radians(angle + i * 360 / count)),
                R * math.sin(math.radians(angle + i * 360 / count)))
               for i in range(count)]
    for li, (lay, stl) in enumerate(zip(layers, layer_stls), 1):
        m = trimesh.load(stl, process=False)
        dist = np.min([np.hypot(m.vertices[:, 0] - cx, m.vertices[:, 1] - cy)
                       for cx, cy in centers], axis=0)
        if dist.min() < min_keep:
            print(f'BAD KEEPOUT {pat}{suffix} layer {li}: min dist {dist.min():.4f} < {min_keep:.4f}')
            bad += 1


def pattern_tests():
    print('== all patterns with finger hole enabled (defaults)')
    for pat in PATTERNS:
        _pattern_case(pat, 1)
    print('== patterns with multiple finger holes')
    for pat, count in [('spiral', 2), ('rosette', 3), ('cog', 2)]:
        _pattern_case(pat, count)
    # print-plate integration with a pattern and the finger hole
    for pat in ['spiral', 'cog']:
        test('print_plate', {'finger_hole_enabled': True, 'gear_pattern': pat}, f'plate {pat}')
        test('print_plate_body', {'finger_hole_enabled': True, 'gear_pattern': pat}, f'plate_body {pat}')
        test('print_plate_pattern_1', {'finger_hole_enabled': True, 'gear_pattern': pat}, f'plate_p1 {pat}')
        if pat in TWO_COLOR:
            test('print_plate_pattern_2', {'finger_hole_enabled': True, 'gear_pattern': pat}, f'plate_p2 {pat}')
    test('print_plate', {'finger_hole_enabled': True, 'gear_pattern': 'rosette',
                         'finger_hole_count': 3}, 'plate rosette count 3')
    test('print_plate_body', {'finger_hole_enabled': True, 'gear_pattern': 'rosette',
                              'finger_hole_count': 3}, 'plate_body rosette count 3')


if __name__ == '__main__':
    check_equivalence()

    print('== defaults and geometry volume')
    # Base gear volume for the delta (finger hole disabled)
    volume_check('default', {}, dict(R=21, r=7.5, c=1.5, t=10))
    test('print_plate', {'finger_hole_enabled': True}, 'default plate')
    test('assembly', {'finger_hole_enabled': True}, 'default assembly', loose=True)

    print('== parameter variations')
    for p, v in [('finger_hole_diameter', 12), ('finger_hole_diameter', 16),
                 ('finger_hole_edge_distance', 9.25), ('finger_hole_edge_distance', 10.75),
                 ('finger_hole_angle', 0), ('finger_hole_angle', 45),
                 ('finger_hole_angle', 132), ('finger_hole_angle', -48),
                 ('finger_hole_chamfer', 0)]:
        test('gear', {'finger_hole_enabled': True, p: v}, f'{p}={v}')
    # volume checks for chosen variants
    volume_check('diam16', {'finger_hole_diameter': 16}, dict(R=21, r=8, c=1.5, t=10))
    volume_check('diam12', {'finger_hole_diameter': 12}, dict(R=21, r=6, c=1.5, t=10))
    volume_check('chamfer0', {'finger_hole_chamfer': 0}, dict(R=21, r=7.5, c=0, t=10))
    volume_check('chamfer24', {'finger_hole_chamfer': 2.4, 'finger_hole_diameter': 12,
                               'finger_hole_edge_distance': 9.25},
                 dict(R=22, r=6, c=2.4, t=10))
    volume_check('thick12', {'gear_thickness': 12, 'finger_hole_chamfer': 2.0, 'finger_hole_diameter': 14},
                 dict(R=21, r=7, c=2.0, t=12))
    volume_check('t20', {'gear_teeth': 20, 'finger_hole_edge_distance': 11.75, 'finger_hole_diameter': 16,
                         'finger_hole_chamfer': 2.0},
                 dict(R=32, r=8, c=2.0, t=10))
    volume_check('t20_default_edge', {'gear_teeth': 20},
                 dict(R=33.5, r=7.5, c=1.5, t=10))
    volume_check('t12', {'gear_teeth': 12, 'finger_hole_edge_distance': 6.75, 'finger_hole_diameter': 8,
                         'finger_hole_chamfer': 1.0},
                 dict(R=17, r=4, c=1.0, t=10))
    for te in [12, 20]:
        test('print_plate', {'gear_teeth': te, 'finger_hole_enabled': True,
                             'finger_hole_edge_distance': 6.75 if te == 12 else 11.75,
                             'finger_hole_diameter': 8 if te == 12 else 16,
                             'finger_hole_chamfer': 1.0 if te == 12 else 2.0}, f'plate t{te}')
    test('gear', {'crank_enabled': True, 'gear_teeth': 20}, 'crank edge follows 20t')
    for cs in [48, 64, 128]:
        test('gear', {'finger_hole_enabled': True, 'curve_segments': cs}, f'cs {cs}')

    print('== multiple finger holes')
    for cnt in [2, 3, 4, 6, 7]:
        test('gear', {'finger_hole_enabled': True, 'finger_hole_count': cnt}, f'count {cnt}')
    for cnt in [2, 3, 6]:
        test('print_plate', {'finger_hole_enabled': True, 'finger_hole_count': cnt}, f'plate count {cnt}')
    test('assembly', {'finger_hole_enabled': True, 'finger_hole_count': 3}, 'assembly count 3', loose=True)
    test('gear', {'finger_hole_enabled': True, 'finger_hole_count': 2, 'finger_hole_angle': 0},
         'count 2 angle 0')
    volume_check('count2', {'finger_hole_count': 2}, dict(R=21, r=7.5, c=1.5, t=10, count=2))
    volume_check('count3', {'finger_hole_count': 3}, dict(R=21, r=7.5, c=1.5, t=10, count=3))
    volume_check('count3_t20', {'gear_teeth': 20, 'finger_hole_edge_distance': 11.75,
                               'finger_hole_diameter': 16, 'finger_hole_chamfer': 2.0,
                               'finger_hole_count': 3},
                 dict(R=32, r=8, c=2.0, t=10, count=3))
    test('gear', {'finger_hole_enabled': True, 'finger_hole_count': 2, 'crank_enabled': True},
         'crank+2 fingers')
    test('print_plate', {'finger_hole_enabled': True, 'finger_hole_count': 2, 'crank_enabled': True},
         'plate crank+2 fingers')

    print('== crank + finger hole combinations')
    test('gear', {'finger_hole_enabled': True, 'crank_enabled': True}, 'crank+finger gear')
    test('print_plate', {'finger_hole_enabled': True, 'crank_enabled': True}, 'crank+finger plate')
    test('assembly', {'finger_hole_enabled': True, 'crank_enabled': True}, 'crank+finger assembly', loose=True)
    for ang in [42, 45, 222]:
        test('gear', {'finger_hole_enabled': True, 'crank_enabled': True, 'finger_hole_angle': ang},
             f'crank+finger angle {ang}')
    test('gear', {'finger_hole_enabled': True, 'crank_enabled': True,
                  'crank_style': 'stubby', 'finger_hole_angle': 60}, 'crank stubby+finger')
    test('gear', {'finger_hole_enabled': True, 'crank_enabled': True, 'gear_pattern': 'rosette'},
         'crank+finger+rosette')

    pattern_tests()

    print('== randomized valid combinations')
    random.seed(21)
    for i in range(10):
        while True:
            d = round(random.uniform(7.0, 15.5), 2)
            c = round(random.uniform(0.0, 2.2), 2)
            env = d / 2 + c
            # edge distance E: roots need E > env + 0.1; bearing needs gear_rf - E - env > 11.03 + 0.1
            elo = env + 0.1 + 0.02
            ehi = 31.25 - (11.03 + 0.1 + env) - 0.02
            if elo < ehi and 2 * c < 9.5:
                E = round(random.uniform(elo, ehi), 2)
                ang = round(random.uniform(-180, 180), 1)
                break
        defs = {'finger_hole_enabled': True, 'finger_hole_diameter': d,
                'finger_hole_edge_distance': E, 'finger_hole_angle': ang,
                'finger_hole_chamfer': c}
        test('gear', defs, f'rand{i}')

    print('== expected assertion failures')
    fails = [
        ('gear', {'finger_hole_enabled': True, 'finger_hole_diameter': 1}, 'diam too small'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_diameter': 2}, 'diam == 2'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_edge_distance': 0}, 'edge distance 0'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_chamfer': -0.1}, 'negative chamfer'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_chamfer': 5.0}, 'chamfer too large'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_diameter': 18,
                  'finger_hole_edge_distance': 12}, 'cuts bearing pocket'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_edge_distance': 8.25}, 'cuts tooth roots'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_edge_distance': 11.25}, 'near bearing pocket'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_count': 0}, 'count zero'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_count': -1}, 'count negative'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_count': 2.5}, 'count fractional'),
        ('gear', {'finger_hole_enabled': True, 'finger_hole_count': 8}, 'count too high overlaps'),
        ('gear', {'finger_hole_enabled': True, 'crank_enabled': True,
                  'finger_hole_count': 6}, 'count 6 overlaps crank'),
        ('gear', {'finger_hole_enabled': True, 'crank_enabled': True,
                  'finger_hole_angle': 132}, 'overlaps crank same angle'),
        ('gear', {'finger_hole_enabled': True, 'crank_enabled': True,
                  'finger_hole_angle': 100}, 'overlaps crank nearby angle'),
    ]
    for part, defs, tag in fails:
        test(part, defs, tag, should_fail=True, verbose=True)

    print('sweep_finger_hole done: total', n, 'bad', bad, 'expected_assert_fails', expf)
