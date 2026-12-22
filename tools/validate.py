import sys, os, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, trimesh
from cmpsec import compare
from view import get_mesh

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_work', 'base')
GEAR='gear_fine'; BASE='base_fine'; CAP='cap_fine'

def meshinfo():
    ref = {'gear': ('gear', 37920.1004, 13920.49), 'mount': ('base', 4773.9140, 3707.52), 'cap': ('cap', 1081.9006, 757.78)}
    for p in ['gear', 'mount', 'cap']:
        m = trimesh.load(os.path.join(OUT, p + '.stl'), process=True); m.merge_vertices()
        e = m.edges_sorted; u, c = np.unique(e, axis=0, return_counts=True)
        rn, rv, ra = ref[p]
        print(f'{p:5s} tris={len(m.faces):5d} vol={m.volume:10.3f} (ref {rv:10.3f}, {100*(m.volume-rv)/rv:+.3f}%) area={m.area:9.2f} (ref {ra:.2f}) watertight={m.is_watertight} nonman={int((c>2).sum())}')
        print('      bounds', np.round(m.bounds, 4).tolist())
    return ref

def report(label, rows, thresh=1.5):
    worst = max(rows, key=lambda r: r[3])
    print(f'{label}: n={len(rows)} max_symdiff={worst[3]:.4f} at {[round(float(x),3) if not isinstance(x,str) else x for x in worst[0]]} (ref_area={worst[1]:.2f}, ours={worst[2]:.2f})')
    bad = [r for r in rows if r[3] > thresh]
    for r in bad[:25]:
        print('   !! at', [round(float(x),3) if not isinstance(x,str) else x for x in r[0]], f'ref={r[1]:.3f} ours={r[2]:.3f} symdiff={r[3]:.4f}')
    return len(bad)

if __name__ == '__main__':
    ref = meshinfo()
    meshes = {p: trimesh.load(os.path.join(OUT, p + '.stl'), process=True) for p in ['gear', 'mount', 'cap']}
    tests = []
    # ---- gear: horizontal slices, vertical slices through axis at many angles
    m = meshes['gear']
    zs = [0.02, 0.1, 0.4, 0.8, 1.2, 1.48, 1.6, 1.69, 1.75, 2.5, 4.0, 5.5, 7.0, 8.59, 8.7, 9.19, 9.3, 9.8, 9.98]
    rows = []
    for z in zs:
        a, b, d, _, _ = compare(GEAR, m, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    nb = report('GEAR z-slices', rows, 3.0)
    rows = []
    for ang in range(0, 180, 7):
        t = np.radians(ang); n = [-np.sin(t), np.cos(t), 0]
        for off in [0.0]:
            a, b, d, _, _ = compare(GEAR, m, [0, 0, 5], n); rows.append(([ang, 0, 5], a, b, d))
    nb += report('GEAR vertical slices (through axis, 7deg steps)', rows, 2.0)
    # ---- mount
    m = meshes['mount']
    zs = [0.02, 0.3, 0.59, 0.61, 0.8, 1.0, 1.5, 1.9, 2.1, 2.6, 3.0, 3.3, 3.5, 3.75, 4.2, 5.0, 6.0, 7.0, 8.0, 10.0, 14.0, 15.0, 15.7, 16.0, 16.3, 16.6, 16.9, 17.05]
    rows = []
    for z in zs:
        a, b, d, _, _ = compare(BASE, m, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    report('MOUNT z-slices', rows, 2.0)
    rows = []
    # vertical slices: through magnet center (90deg => plane XZ y=0? magnet at +y: plane x=0), through teeth center 45deg, through tooth gap 0deg
    for ang, org in [(0, [0,0,5]), (20, [0,0,5]), (45, [0,0,5]), (90, [0,0,5]), (135, [0,0,5]), (210, [0,0,5]), (330, [0,0,5]), (15, [0,0,5]), (37, [0,0,5])]:
        t = np.radians(ang); n = [-np.sin(t), np.cos(t), 0]
        a, b, d, _, _ = compare(BASE, m, org, n); rows.append(([ang, 0, 0], a, b, d))
    # vertical slices offset from axis through tooth recess edges
    for x in [0.8, 1.4, 2.0, 2.8, 3.5]:
        a, b, d, _, _ = compare(BASE, m, [x, 0, 5], [1, 0, 0]); rows.append((['x=', x, 0], a, b, d))
    report('MOUNT vertical slices', rows, 1.5)
    # ---- cap
    m = meshes['cap']
    zs = [0.02, 0.07, 0.13, 0.2, 0.4, 0.6, 0.74, 0.76, 0.78, 0.81, 0.84, 1.0, 1.5, 2.0, 2.2, 2.3, 2.5, 3.0, 4.0, 4.45, 4.6, 5.0, 5.2, 5.8, 5.95]
    rows = []
    for z in zs:
        a, b, d, _, _ = compare(CAP, m, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    report('CAP z-slices', rows, 1.5)
    rows = []
    for ang in [0, 11, 20, 25, 45, 64, 70, 90]:
        t = np.radians(ang); n = [-np.sin(t), np.cos(t), 0]
        a, b, d, _, _ = compare(CAP, m, [0, 0, 3], n); rows.append(([ang, 0, 0], a, b, d))
    report('CAP vertical slices', rows, 1.0)
