import sys, subprocess, numpy as np, trimesh, os
import pathlib
_MAC = '/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD'
OSCAD = os.environ.get('OPENSCAD') or (_MAC if os.path.exists(_MAC) else 'openscad')
TOOLS_DIR = pathlib.Path(__file__).resolve().parent
WORK_DIR = TOOLS_DIR / '_work'
REPO_DIR = TOOLS_DIR.parent

def render(scad, out, defines=None):
    cmd=[OSCAD, '-o', out]
    if defines:
        for k,v in defines.items():
            cmd += ['-D', f'{k}={v}']
    cmd.append(scad)
    r=subprocess.run(cmd, capture_output=True, text=True)
    err=[l for l in (r.stdout+r.stderr).splitlines() if ('ERROR' in l or 'WARNING' in l)]
    return err

def _stats(V, F):
    m=trimesh.Trimesh(V, F, process=False); m.merge_vertices()
    e=m.edges_sorted
    u,c=np.unique(e,axis=0,return_counts=True)
    return dict(faces=len(m.faces), vol=round(float(m.volume),3), area=round(float(m.area),2),
                watertight=bool(m.is_watertight), nonmanifold=int((c>2).sum()), boundary=int((c==1).sum()),
                bodies=int(m.body_count), bounds=np.round(m.bounds,4).tolist())

def check(stl, drop_degenerate=True):
    """STL health. Manifold sometimes emits harmless zero-area triangles; a mesh is
    accepted if the raw mesh is watertight+manifold, or (when degenerate triangles
    are present) if dropping zero-area faces yields a watertight+manifold mesh."""
    m=trimesh.load(stl, process=True); m.merge_vertices()
    V=m.vertices; F=m.faces
    ar=0.5*np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]]),axis=1)
    ndeg=int((ar<1e-10).sum())
    raw=_stats(V, F)
    res=dict(raw); res['deg']=ndeg; res['mode']='raw'
    if raw['watertight'] and raw['nonmanifold']==0:
        return res
    if ndeg>0:
        alt=_stats(V, F[ar>=1e-10]); alt['deg']=ndeg; alt['mode']='drop_deg'
        if alt['watertight'] and alt['nonmanifold']==0:
            return alt
        alt['mode']='bad(both)'; return alt
    res['mode']='bad'; return res

if __name__=='__main__':
    scad=sys.argv[1]; out=sys.argv[2]
    defs={}
    for a in sys.argv[3:]:
        k,v=a.split('=',1); defs[k]=v
    err=render(scad,out,defs)
    for e in err[:8]: print(e)
    print(check(out))
