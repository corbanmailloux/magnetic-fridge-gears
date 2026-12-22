#!/usr/bin/env python3
"""Combine STL parts that share one coordinate frame into a multi-object 3MF.

Usage:
    stl_parts_to_3mf.py out.3mf name1=part1.stl [name2=part2.stl ...]

Unlike OpenSCAD's own 3MF export (one merged object with per-triangle colors,
which many slicers import as a single body), this writes one 3MF <object> per
input STL plus one <build><item> each, all at identity transform. Slicers
import them as separate named parts/objects in the shared coordinate frame,
so each part can be assigned its own filament.
"""
import sys, os, struct, zipfile
from xml.sax.saxutils import quoteattr, escape

CONTENT_TYPES = '''<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
\t<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
\t<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
</Types>
'''

RELS = '''<?xml version="1.0" encoding="utf-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
\t<Relationship Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model" Id="rel0"/>
</Relationships>
'''


def read_stl(path):
    """Read ASCII or binary STL -> (vertices, triangles) with welded vertices."""
    with open(path, 'rb') as f:
        data = f.read()
    raw_tris = []
    binary = False
    if len(data) >= 84:
        n = struct.unpack_from('<I', data, 80)[0]
        if 84 + 50 * n == len(data):
            binary = True
            for i in range(n):
                vals = struct.unpack_from('<12fH', data, 84 + 50 * i)
                raw_tris.append((vals[3:6], vals[6:9], vals[9:12]))
    if not binary:
        # ASCII STL: every facet has three "vertex x y z" lines
        cur = []
        for line in data.decode('utf-8', errors='replace').splitlines():
            s = line.strip()
            if s.startswith('vertex '):
                parts = s.split()
                cur.append((float(parts[1]), float(parts[2]), float(parts[3])))
                if len(cur) == 3:
                    raw_tris.append(tuple(cur))
                    cur = []
    if not raw_tris:
        raise ValueError(f'no triangles found in {path}')
    verts = []
    index = {}
    faces = []
    for tri in raw_tris:
        ids = []
        for v in tri:
            key = tuple(0.0 if x == 0 else float(x) for x in v)
            vid = index.get(key)
            if vid is None:
                vid = len(verts)
                index[key] = vid
                verts.append(key)
            ids.append(vid)
        if ids[0] != ids[1] and ids[1] != ids[2] and ids[0] != ids[2]:
            faces.append(tuple(ids))
    return verts, faces


def build_3mf(parts, out_path, title=None):
    """parts: list of (name, stl_path)."""
    xml = ['<?xml version="1.0" encoding="utf-8"?>',
           '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
           f'\t<metadata name="Title" preserve="1">{escape(title or os.path.basename(out_path))}</metadata>',
           '\t<metadata name="Application" preserve="1">stl_parts_to_3mf.py</metadata>',
           '\t<resources>',
           '\t\t<basematerials id="1">',
           '\t\t\t<base name="Default" displaycolor="#F9D72CFF"/>',
           '\t\t</basematerials>']
    total_tris = 0
    for oid, (name, path) in enumerate(parts, start=1):
        verts, faces = read_stl(path)
        total_tris += len(faces)
        xml.append(f'\t\t<object id="{oid}" name={quoteattr(name)} type="model" pid="1" pindex="0">')
        xml.append('\t\t\t<mesh>')
        xml.append('\t\t\t\t<vertices>')
        for x, y, z in verts:
            xml.append(f'\t\t\t\t\t<vertex x="{x:.9g}" y="{y:.9g}" z="{z:.9g}" />')
        xml.append('\t\t\t\t</vertices>')
        xml.append('\t\t\t\t<triangles>')
        for a, b, c in faces:
            xml.append(f'\t\t\t\t\t<triangle v1="{a}" v2="{b}" v3="{c}" />')
        xml.append('\t\t\t\t</triangles>')
        xml.append('\t\t\t</mesh>')
        xml.append('\t\t</object>')
    # a single default material so pid/pindex references are valid (colors are
    # assigned per part/filament in the slicer, not per triangle)
    xml.append('\t</resources>')
    xml.append('\t<build>')
    for oid in range(1, len(parts) + 1):
        xml.append(f'\t\t<item objectid="{oid}" />')
    xml.append('\t</build>')
    xml.append('</model>')
    model = '\n'.join(xml) + '\n'
    with zipfile.ZipFile(out_path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('3D/3dmodel.model', model)
        z.writestr('[Content_Types].xml', CONTENT_TYPES)
        z.writestr('_rels/.rels', RELS)
    return len(parts), total_tris


def main(argv):
    if len(argv) < 3:
        print(__doc__, file=sys.stderr)
        return 2
    out_path = argv[1]
    parts = []
    for spec in argv[2:]:
        if '=' not in spec:
            print(f'expected name=file.stl, got {spec!r}', file=sys.stderr)
            return 2
        name, path = spec.split('=', 1)
        parts.append((name, path))
    n, tris = build_3mf(parts, out_path)
    print(f'{out_path}: {n} objects, {tris} triangles')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
