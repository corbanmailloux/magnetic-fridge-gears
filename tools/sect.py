import sys, os, pickle, math
import numpy as np
from stepinfo import *
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopLoc import TopLoc_Location
from OCP.TopAbs import TopAbs_REVERSED
from OCP.BRep import BRep_Tool
import trimesh

CACHE = os.path.join(os.path.dirname(__file__), 'cache')
os.makedirs(CACHE, exist_ok=True)

def tess(path, tol=0.02, ang=0.2, name=None):
    name = name or os.path.splitext(os.path.basename(path))[0].replace(' ', '_')
    cf = os.path.join(CACHE, name + '.pkl')
    if os.path.exists(cf) and os.path.getmtime(cf) > os.path.getmtime(path):
        with open(cf, 'rb') as f:
            return pickle.load(f)
    r = read_step(path)
    s = r.OneShape()
    BRepMesh_IncrementalMesh(s, tol, False, ang, True)
    V = []; F = []
    off = 0
    for f in faces(s):
        loc = TopLoc_Location()
        tri = BRep_Tool.Triangulation_s(f, loc)
        if tri is None:
            continue
        trsf = loc.Transformation()
        n = tri.NbNodes()
        rev = (f.Orientation() == TopAbs_REVERSED)
        pts = np.zeros((n, 3))
        for i in range(1, n + 1):
            p = tri.Node(i).Transformed(trsf)
            pts[i - 1] = (p.X(), p.Y(), p.Z())
        V.append(pts)
        nt = tri.NbTriangles()
        idx = np.zeros((nt, 3), dtype=np.int64)
        for i in range(1, nt + 1):
            t = tri.Triangle(i)
            a, b, c = t.Get()
            idx[i - 1] = (a - 1, c - 1, b - 1) if rev else (a - 1, b - 1, c - 1)
        F.append(idx + off)
        off += n
    V = np.vstack(V); F = np.vstack(F)
    m = {'V': V, 'F': F}
    with open(cf, 'wb') as f:
        pickle.dump(m, f)
    return m

def to_mesh(m):
    return trimesh.Trimesh(vertices=m['V'], faces=m['F'], process=False)

if __name__ == '__main__':
    path = sys.argv[1]
    m = tess(path)
    mesh = to_mesh(m)
    print('bbox', mesh.bounds, 'watertight', mesh.is_watertight, 'vol', mesh.volume)
