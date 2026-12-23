#!/usr/bin/env python3
"""Give OpenSCAD-exported 3MF objects useful component names.

OpenSCAD's 3MF writer hardcodes object names as "OpenSCAD Model 1",
"OpenSCAD Model 2", ... (SCAD code cannot set them). This helper rewrites the
<object name="..."> attributes in an existing 3MF using the object preview
colors from magnet_gear_generator.scad.

Usage:
    name_3mf_parts.py input.3mf [output.3mf] [options]

If output.3mf is omitted, input.3mf is updated in place.

Options:
    --gear-teeth N       name the gear "gear - N teeth"
    --default-label NAME name for an uncolored object (e.g. a single-part export)
    --map HEX=NAME       override/extend the color map, e.g. '#ff0000=pattern 1'

Default color map (matching the generator's preview colors):
    mount, cap, gear, pattern 1, pattern 2, crank handle, crank insert,
    bearing (preview), bearing seals (preview), magnets (preview), screw (preview)

The bearing and screw share the same steel preview color; when a color maps to
several names, objects are assigned those names in document order (matching the
generator's bearing-then-screw top-level output order).
"""
import argparse
import os
import re
import sys
import tempfile
import zipfile
import xml.etree.ElementTree as ET
from xml.sax.saxutils import quoteattr

MODEL_PATH = '3D/3dmodel.model'
DEFAULT_COLOR_NAMES = {
    '#EA9E33': 'mount',
    '#C64C42': 'cap',
    '#3D84C6': 'gear',          # gear without pattern (assembly / print plate)
    '#3D7FB8': 'gear',          # patterned gear body
    '#F2A65A': 'pattern 1',
    '#F4F1DE': 'pattern 2',
    '#669E5B': 'crank handle',
    '#9E70BC': 'crank insert',
    # Bearing and screw share the same steel preview color; assign in output order.
    '#8C8C93': ('bearing (preview)', 'screw (preview)'),
    '#1E1E23': 'bearing seals (preview)',
    '#333338': 'magnets (preview)',
}


def norm_color(value):
    """Normalize #RGB[A] / RRGGBBAA to uppercase #RRGGBB (opaque)."""
    if not value:
        return None
    h = value.strip().strip('"\'').lstrip('#').upper()
    if len(h) == 8:
        h = h[:6]
    if len(h) == 3:
        h = ''.join(c + c for c in h)
    if len(h) != 6 or any(c not in '0123456789ABCDEF' for c in h):
        return None
    return '#' + h


def local(tag):
    return tag.rsplit('}', 1)[-1]


def parse_color_map(extra):
    out = dict(DEFAULT_COLOR_NAMES)
    for spec in extra or []:
        if '=' not in spec:
            raise ValueError(f'expected HEX=NAME, got {spec!r}')
        hexpart, name = spec.split('=', 1)
        color = norm_color(hexpart)
        if not color:
            raise ValueError(f'invalid hex color in {spec!r}')
        name = name.strip()
        if not name:
            raise ValueError(f'empty name in {spec!r}')
        out[color] = name
    return out


def inspect_objects(xml_text):
    """Return [(object_id, old_name, color_or_None), ...] in document order."""
    root = ET.fromstring(xml_text)
    bases = []
    for el in root.iter():
        if local(el.tag) == 'basematerials':
            for child in el:
                if local(child.tag) == 'base':
                    bases.append(norm_color(child.get('displaycolor')))
    objects = []
    for el in root.iter():
        if local(el.tag) != 'object':
            continue
        oid = el.get('id')
        old_name = el.get('name', '')
        color = None
        first_tri = next((c for c in el.iter() if local(c.tag) == 'triangle'), None)
        p1 = first_tri.get('p1') if first_tri is not None else None
        if p1 is not None and p1.isdigit() and int(p1) < len(bases):
            color = bases[int(p1)]
        else:
            pi = el.get('pindex')
            if pi is not None and pi.isdigit() and int(pi) < len(bases):
                color = bases[int(pi)]
        if oid is not None:
            objects.append((oid, old_name, color))
    return objects


def desired_labels(objects, color_map, gear_teeth=None, default_label=None):
    labels = {}
    used = {}
    color_used = {}
    for oid, old_name, color in objects:
        label = None
        entry = color_map.get(color) if color else None
        if isinstance(entry, (tuple, list)):
            index = color_used.get(color, 0)
            color_used[color] = index + 1
            label = entry[min(index, len(entry) - 1)]
        elif entry is not None:
            label = entry
        elif color in (None, '#F9D72C') and default_label:
            label = default_label
        if label is None:
            continue
        if gear_teeth is not None:
            if label == 'gear':
                label = f'gear - {gear_teeth} teeth'
            elif label == 'gear body':
                label = f'gear body - {gear_teeth} teeth'
        count = used.get(label, 0) + 1
        used[label] = count
        final = label if count == 1 else f'{label} {count}'
        labels[oid] = (old_name, final)
    return labels


def rewrite_model_xml(xml_text, labels):
    object_tag = re.compile(r'<object\b[^>]*>', re.S)

    def repl(match):
        tag = match.group(0)
        idm = re.search(r'\bid=(["\'])(.*?)\1', tag)
        if not idm or idm.group(2) not in labels:
            return tag
        old_name, new_name = labels[idm.group(2)]
        if re.search(r'\bname=(["\']).*?\1', tag, flags=re.S):
            return re.sub(
                r'\bname=(["\']).*?\1',
                lambda _: 'name=' + quoteattr(new_name),
                tag, count=1, flags=re.S)
        # OpenSCAD always writes a name, but insert one if missing.
        return re.sub(
            r'\bid=(["\'])(.*?)\1',
            lambda m: m.group(0) + ' name=' + quoteattr(new_name),
            tag, count=1, flags=re.S)

    return object_tag.sub(repl, xml_text)


def run(in_path, out_path, args):
    color_map = parse_color_map(args.map)
    tmp_out = None
    if os.path.abspath(in_path) == os.path.abspath(out_path):
        fd, tmp_out = tempfile.mkstemp(suffix='.3mf', dir=os.path.dirname(os.path.abspath(out_path)) or '.')
        os.close(fd)
        write_path = tmp_out
    else:
        write_path = out_path

    with zipfile.ZipFile(in_path, 'r') as zin:
        names = zin.namelist()
        if MODEL_PATH not in names:
            print(f'{in_path}: no {MODEL_PATH} (not an OpenSCAD 3MF?)', file=sys.stderr)
            return 2
        xml_text = zin.read(MODEL_PATH).decode('utf-8')
        objects = inspect_objects(xml_text)
        labels = desired_labels(objects, color_map, args.gear_teeth, args.default_label)
        if not labels:
            print('no matching objects to rename', file=sys.stderr)
            return 1
        new_xml = rewrite_model_xml(xml_text, labels)
        os.makedirs(os.path.dirname(os.path.abspath(write_path)) or '.', exist_ok=True)
        with zipfile.ZipFile(write_path, 'w', zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = new_xml.encode('utf-8') if item.filename == MODEL_PATH else zin.read(item.filename)
                zout.writestr(item, data)

    if tmp_out:
        os.replace(tmp_out, out_path)

    renamed = 0
    print(f'{out_path}:')
    by_id = {oid: (old, color) for oid, old, color in objects}
    for oid, (old, new) in [(oid, labels[oid]) for oid in labels]:
        color = by_id[oid][1] or 'no color'
        print(f'  object {oid}: {old or "(unnamed)"} -> {new}  [{color}]')
        if old != new:
            renamed += 1
    unknown = [f'{oid}:{old} [{color}]' for oid, old, color in objects if oid not in labels]
    if unknown:
        print('  left unchanged (unknown color; use --map HEX=NAME): ' + ', '.join(unknown))
    print(f'  {renamed} object(s) renamed')
    return 0


def main(argv=None):
    ap = argparse.ArgumentParser(
        description='Rename OpenSCAD 3MF objects using the generator preview colors.',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__.split('\n', 1)[1])
    ap.add_argument('input', help='input .3mf exported by OpenSCAD')
    ap.add_argument('output', nargs='?', help='output .3mf (default: update input in place)')
    ap.add_argument('--gear-teeth', type=int, metavar='N', help='name the gear "gear - N teeth"')
    ap.add_argument('--default-label', metavar='NAME', help='name for an uncolored object')
    ap.add_argument('--map', action='append', default=[], metavar='HEX=NAME',
                    help='override/add color mapping (repeatable)')
    args = ap.parse_args(argv)
    if not args.output:
        args.output = args.input
    try:
        return run(args.input, args.output, args)
    except (ValueError, zipfile.BadZipFile, ET.ParseError) as exc:
        print(f'error: {exc}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
