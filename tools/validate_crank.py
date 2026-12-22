import sys, os, math, warnings
warnings.filterwarnings('ignore')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, trimesh
from stepinfo import *
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopLoc import TopLoc_Location
from OCP.TopAbs import TopAbs_REVERSED, TopAbs_FACE
from OCP.BRep import BRep_Tool
from cmpsec import slice_polygons

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'reference', '')
WORK = os.path.dirname(os.path.abspath(__file__))
CX, CY = -16.477341, 18.299941
FLAT = 2.5926
L_INS = 13.2
H_HANDLE = 25.0

def shape_mesh(so, xf, lin=0.01, ang=0.12):
    BRepMesh_IncrementalMesh(so, lin, False, ang, True)
    V = []; F = []; off = 0
    for f in faces(so):
        loc = TopLoc_Location(); tri = BRep_Tool.Triangulation_s(f, loc)
        if tri is None: continue
        trsf = loc.Transformation(); n = tri.NbNodes()
        rev = (f.Orientation() == TopAbs_REVERSED)
        pts = np.zeros((n, 3))
        for i in range(1, n + 1):
            p = tri.Node(i).Transformed(trsf); pts[i - 1] = xf(p.X(), p.Y(), p.Z())
        V.append(pts)
        nt = tri.NbTriangles(); idx = np.zeros((nt, 3), dtype=np.int64)
        for i in range(1, nt + 1):
            a, b, c = tri.Triangle(i).Get()
            idx[i - 1] = (a - 1, c - 1, b - 1) if rev else (a - 1, b - 1, c - 1)
        F.append(idx + off); off += n
    return trimesh.Trimesh(vertices=np.vstack(V), faces=np.vstack(F), process=False)

def compare_meshes(ref, ours, origin, normal):
    a = slice_polygons(ref, origin, normal)
    b = slice_polygons(ours, origin, normal)
    if a.is_empty and b.is_empty: return 0.0, 0.0, 0.0
    if a.is_empty or b.is_empty: return a.area, b.area, max(a.area, b.area)
    return a.area, b.area, a.symmetric_difference(b).area

if __name__ == '__main__':
    OUT = os.path.join(WORK, '_work', 'feat')
    # reference solids
    r = read_step(SRC + 'Crank Components.step'); sl = solids(r.OneShape())
    ref_handle = shape_mesh(sl[0], lambda x, y, z: (x - CX, y - CY, z - 10.0))
    ref_insert = shape_mesh(sl[1], lambda x, y, z: (x - CX, L_INS / 2 - (z - 2.7), (y - CY) + FLAT))
    r2 = read_step(SRC + 'Old Gear Design with Crank Hole.step'); ref_gear = shape_mesh(solids(r2.OneShape())[0], lambda x, y, z: (x, y, z))
    print('ref handle vol %.3f bbox %s' % (ref_handle.volume, ref_handle.bounds.round(3).tolist()))
    print('ref insert vol %.3f bbox %s' % (ref_insert.volume, ref_insert.bounds.round(3).tolist()))
    print('ref gear   vol %.3f bbox %s' % (ref_gear.volume, ref_gear.bounds.round(3).tolist()))

    ours_handle = trimesh.load(os.path.join(OUT, 'crank_handle.stl'), process=True)
    ours_insert = trimesh.load(os.path.join(OUT, 'crank_insert.stl'), process=True)
    ours_gear = trimesh.load(os.path.join(OUT, 'gear.stl'), process=True)
    for name, ref, ours in [('handle', ref_handle, ours_handle), ('insert', ref_insert, ours_insert), ('gear', ref_gear, ours_gear)]:
        print(f'{name:7s} ours vol {ours.volume:9.3f}  ref {ref.volume:9.3f}  diff {ours.volume-ref.volume:+.3f} ({100*(ours.volume-ref.volume)/ref.volume:+.3f}%)  areas {ours.area:.2f}/{ref.area:.2f}')

    def report(label, rows, thresh=1.0):
        worst = max(rows, key=lambda x: x[3])
        print(f'{label}: n={len(rows)} max_symdiff={worst[3]:.4f} at {[round(float(v),2) for v in worst[0]]} (ref_area={worst[1]:.2f}, ours={worst[2]:.2f})')
        bad = [x for x in rows if x[3] > thresh]
        for x in bad[:12]: print('   !!', [round(float(v),2) for v in x[0]], 'ref=%.3f ours=%.3f diff=%.4f'%(x[1],x[2],x[3]))
        return len(bad)

    # ---- handle: z slices (handle-local)
    rows = []
    for z in [0.1, 0.3, 0.55, 0.65, 2.0, 2.6, 2.7, 2.8, 2.895, 2.95, 3.5, 4.0, 4.5, 5.0, 5.05, 5.15, 5.5, 6.0, 6.09, 8.0, 10.0, 13.5, 17.0, 20.0, 22.5, 24.0, 24.7, 24.95]:
        a, b, d = compare_meshes(ref_handle, ours_handle, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    report('HANDLE z-slices', rows, 0.8)
    # vertical slices through axis at several angles
    rows = []
    for ang in [2, 8, 15, 22, 29, 37, 45, 52, 58, 67, 75, 85, 95, 105, 115, 128, 140, 155, 170, 178]:
        t = math.radians(ang); n = [-math.sin(t), math.cos(t), 0]
        a, b, d = compare_meshes(ref_handle, ours_handle, [0, 0, 12], n); rows.append(([ang, 0, 0], a, b, d))
    report('HANDLE vertical slices (through axis)', rows, 0.8)
    # ---- insert: z slices in print orientation (z = local y + flat => local y = z - flat); use y-local slices instead: plane normal (0,1,0) at y = yv
    rows = []
    for yv in [-2.5, -2.0, -1.5, 0.0, 1.0, 1.5, 2.2, 2.5, 2.6]:
        pass
    rows = []
    # slices perpendicular to insert axis: in print coords that is plane normal (0,1,0) at Y = y
    for y in [-6.55, -6.0, -5.0, -3.5, -2.0, -0.5, 0.5, 2.0, 3.5, 4.4, 4.5, 4.6, 5.0, 5.5, 6.0, 6.5]:
        a, b, d = compare_meshes(ref_insert, ours_insert, [0, y, 0], [0, 1, 0]); rows.append(([0, y, 0], a, b, d))
    report('INSERT axis-perpendicular slices (local z_i = 6.6 - y)', rows, 0.5)
    # slices perpendicular to the flat-normal direction: plane normal (0,0,1) at z (distance from bed)
    rows = []
    for z in [0.05, 0.3, 0.6, 1.0, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.25]:
        a, b, d = compare_meshes(ref_insert, ours_insert, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    report('INSERT height slices (print orientation z)', rows, 0.5)
    rows = []
    for x in [-4.0, -3.0, -2.0, -1.4, 0.0, 1.4, 2.0, 3.0, 4.0]:
        a, b, d = compare_meshes(ref_insert, ours_insert, [x, 0, 3], [1, 0, 0]); rows.append(([x, 0, 0], a, b, d))
    report('INSERT x-slices', rows, 0.5)
    # ---- gear with crank hole: z slices & plane through crank center
    rows = []
    for z in [0.1, 1.0, 2.5, 4.0, 4.9, 5.1, 6.0, 8.0, 9.9]:
        a, b, d = compare_meshes(ref_gear, ours_gear, [0, 0, z], [0, 0, 1]); rows.append(([0, 0, z], a, b, d))
    report('GEAR(with crank hole) z-slices', rows, 2.5)
    rows = []
    ang = 132.0; t = math.radians(ang); n = [-math.sin(t), math.cos(t), 0]
    for off in [-3.0, 0.0, 3.0, 6.0]:
        # plane parallel to the crank radial plane, offset along tangent
        tg = [-math.sin(t), math.cos(t), 0]
        org = [off * tg[0], off * tg[1], 5]
        a, b, d = compare_meshes(ref_gear, ours_gear, org, n); rows.append(([off, 0, 0], a, b, d))
    report('GEAR slices along crank radial plane', rows, 2.5)
