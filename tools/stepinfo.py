import sys, math
from OCP.STEPControl import STEPControl_Reader
from OCP.IFSelect import IFSelect_RetDone
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID, TopAbs_SHELL, TopAbs_FACE, TopAbs_EDGE, TopAbs_VERTEX, TopAbs_WIRE
from OCP.TopoDS import TopoDS
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.BRepAdaptor import BRepAdaptor_Surface, BRepAdaptor_Curve
from OCP.GeomAbs import (GeomAbs_Plane, GeomAbs_Cylinder, GeomAbs_Cone, GeomAbs_Sphere,
                         GeomAbs_Torus, GeomAbs_BSplineSurface, GeomAbs_BezierSurface,
                         GeomAbs_Line, GeomAbs_Circle, GeomAbs_BSplineCurve, GeomAbs_Ellipse)
from OCP.BRepCheck import BRepCheck_Analyzer

def read_step(path):
    r = STEPControl_Reader()
    st = r.ReadFile(path)
    assert st == IFSelect_RetDone, st
    r.TransferRoots()
    return r

def bb(shape):
    b = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, b, True, False)
    return (b.GetXMin(), b.GetYMin(), b.GetZMin(), b.GetXMax(), b.GetYMax(), b.GetZMax())

def vol(shape):
    g = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, g)
    return g.Mass()

def area(shape):
    g = GProp_GProps()
    BRepGProp.SurfaceProperties_s(shape, g)
    return g.Mass()

def solids(shape):
    res = []
    e = TopExp_Explorer(shape, TopAbs_SOLID)
    while e.More():
        res.append(TopoDS.Solid(e.Current()))
        e.Next()
    return res

def faces(shape):
    res = []
    e = TopExp_Explorer(shape, TopAbs_FACE)
    while e.More():
        res.append(TopoDS.Face(e.Current()))
        e.Next()
    return res

def stype(t):
    return {GeomAbs_Plane:'plane', GeomAbs_Cylinder:'cyl', GeomAbs_Cone:'cone', GeomAbs_Sphere:'sphere',
            GeomAbs_Torus:'torus', GeomAbs_BSplineSurface:'bspline', GeomAbs_BezierSurface:'bezier'}.get(t, str(t))

def ctype(t):
    return {GeomAbs_Line:'line', GeomAbs_Circle:'circle', GeomAbs_BSplineCurve:'bspline', GeomAbs_Ellipse:'ellipse'}.get(t, str(t))

if __name__ == '__main__':
    path = sys.argv[1]
    r = read_step(path)
    s = r.OneShape()
    print('file', path)
    print('valid', BRepCheck_Analyzer(s).IsValid())
    sl = solids(s)
    print('nsolids', len(sl))
    for i, so in enumerate(sl):
        print(f'--- solid {i}: vol={vol(so):.4f} area={area(so):.2f} bb={tuple(round(x,4) for x in bb(so))}')
