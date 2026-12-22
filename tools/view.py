import sys, os, math
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sect import tess, to_mesh
import trimesh

import pathlib
REF = pathlib.Path(__file__).resolve().parent.parent / 'reference'
SRC = str(REF) + os.sep
PARTS = {
    'base': SRC + 'Mount - Base.step',
    'cap': SRC + 'Mount - Cap.step',
    'gear': SRC + 'Gear - 15 tooth (5mod, 20deg).step',
    'base_fine': SRC + 'Mount - Base.step',
    'cap_fine': SRC + 'Mount - Cap.step',
    'gear_fine': SRC + 'Gear - 15 tooth (5mod, 20deg).step',
}

_meshes = {}
def get_mesh(name):
    if name not in _meshes:
        if name.endswith('_fine'):
            _meshes[name] = to_mesh(tess(PARTS[name], tol=0.003, ang=0.06, name=os.path.splitext(os.path.basename(PARTS[name]))[0].replace(' ', '_') + '_fine'))
        else:
            _meshes[name] = to_mesh(tess(PARTS[name]))
    return _meshes[name]

COLORS = {'base': 'tab:blue', 'cap': 'tab:red', 'gear': 'tab:green'}

def section(mesh, plane_origin, plane_normal):
    sec = mesh.section(plane_origin=plane_origin, plane_normal=plane_normal)
    if sec is None:
        return np.zeros((0, 3, 2))
    return np.array([np.asarray(d) for d in sec.entities])  # list of polylines

def plot_section(ax, names, origin, normal, u, v, colors=True, lw=1.0):
    # u, v basis in plane
    for n in names:
        m = get_mesh(n)
        sec = m.section(plane_origin=origin, plane_normal=normal)
        if sec is None:
            continue
        c = COLORS[n] if colors else 'k'
        for ent in sec.entities:
            pts = sec.vertices[ent.points]
            x = pts @ np.asarray(u); y = pts @ np.asarray(v)
            ax.plot(x, y, color=c, lw=lw)
    ax.set_aspect('equal')

if __name__ == '__main__':
    # CLI: view.py <mode> <out.png> [names...]
    mode = sys.argv[1]; out = sys.argv[2]
    names = sys.argv[3:] or ['base', 'cap', 'gear']
    fig, axs = plt.subplots(2, 2, figsize=(16, 16))
    # XZ section (y=0), looking from -y: u=x, v=z
    plot_section(axs[0,0], names, [0,0,0], [0,1,0], [1,0,0], [0,0,1])
    axs[0,0].set_title('XZ section (y=0)  u=x v=z')
    # YZ section (x=0), looking from +x: u=y, v=z
    plot_section(axs[0,1], names, [0,0,0], [1,0,0], [0,1,0], [0,0,1])
    axs[0,1].set_title('YZ section (x=0)  u=y v=z')
    # XY section at z=?
    z = float(mode)
    plot_section(axs[1,0], names, [0,0,z], [0,0,1], [1,0,0], [0,1,0])
    axs[1,0].set_title(f'XY section z={z}')
    # XY section at z= -2.5
    plot_section(axs[1,1], names, [0,0,-2.5], [0,0,1], [1,0,0], [0,1,0])
    axs[1,1].set_title('XY section z=-2.5')
    axs[0,0].set_xlim(-45, 45); axs[0,0].set_ylim(-10, 20)
    axs[0,1].set_xlim(-45, 45); axs[0,1].set_ylim(-10, 20)
    fig.tight_layout()
    fig.savefig(out, dpi=110)
    print('saved', out)
