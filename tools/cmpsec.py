import sys, os, math
import numpy as np
import trimesh
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.validation import make_valid
sys.path.insert(0, os.path.dirname(__file__))
from view import get_mesh

# reference (individual STEP) coordinates of our exported print parts:
#   gear part : back at z=0  -> ref gear coords: offset 0
#   mount part: bottom at z=0 -> ref "Mount - Base.step" bottom at z=-5.5: offset z -5.5
#   cap part  : bottom at z=0 -> ref "Mount - Cap.step" bottom at z=9.45: offset z +9.45
OFFSETS = {'gear': (0,0,0), 'base': (0,0,-5.5), 'cap': (0,0,9.45), 'gear_fine': (0,0,0), 'base_fine': (0,0,-5.5), 'cap_fine': (0,0,9.45)}

def _basis(normal):
    n = np.array(normal, float); n /= np.linalg.norm(n)
    a = np.array([1.0, 0, 0]) if abs(n[0]) < 0.9 else np.array([0, 1.0, 0])
    u = a - np.dot(a, n) * n; u /= np.linalg.norm(u)
    v = np.cross(n, u)
    return u, v

def slice_polygons(mesh, origin, normal, shift=(0.0, 0.0, 0.0)):
    u, v = _basis(normal)
    shift = np.array(shift, float)
    sec = mesh.section(plane_origin=origin, plane_normal=normal)
    if sec is None:
        return Polygon()
    res = Polygon()
    for loop in sec.discrete:
        pts = np.asarray(loop) - shift
        if len(pts) < 3:
            continue
        xy = np.column_stack((pts @ u, pts @ v))
        if np.allclose(xy[0], xy[-1]):
            xy = xy[:-1]
        try:
            p = Polygon(xy).buffer(0)
            if not p.is_valid:
                p = make_valid(p)
            if p.is_empty:
                continue
            p = p.buffer(0)
            res = res.symmetric_difference(p)
        except Exception as e:
            pass
    return res.buffer(0) if not res.is_empty else res

def compare(refname, ours, origin, normal):
    ref = get_mesh(refname)
    off = np.array(OFFSETS[refname], float)
    o = np.array(origin, float) + off
    a = slice_polygons(ref, o, normal, shift=off)
    b = slice_polygons(ours, origin, normal)
    if a.is_empty and b.is_empty:
        return 0.0, 0.0, 0.0, a, b
    if a.is_empty or b.is_empty:
        return a.area, b.area, max(a.area, b.area), a, b
    diff = a.symmetric_difference(b)
    return a.area, b.area, diff.area, a, b
