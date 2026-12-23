# Magnetic Gear Generator

Parametric magnetic gear assembly and its print-plate deliverables.

## Language

**Printable part**:
One of the physical pieces of the printed model: mount, cap, gear, crank handle, or crank insert.
_Avoid_: Piece, component, part (when the output selector is meant)

**Mount**:
The base part that holds the magnets and the center post.
_Avoid_: Base, mount base

**Cap**:
The part that retains the gear on the center post.
_Avoid_: Post cap

**Gear**:
The spur gear, including any active face pattern, crank hole, and finger holes.

**Gear body**:
The single-color bulk of the gear, excluding its pattern layers.
_Avoid_: Gear base

**Face pattern**:
An optional multi-color inlaid design on the gear front face.
_Avoid_: Inlay, pattern (alone, when ambiguous)

**Pattern layer**:
One color-specific part of a face pattern. It is a separate object in a print plate 3MF but fuses with the gear body when printed.
_Avoid_: Color layer, pattern inlay

**Assembly**:
The preview arrangement showing how the parts fit together, including dummy hardware. It is not a printable body.

**Print plate**:
The print-ready arrangement of all printable parts, each in its print orientation.
_Avoid_: Plate (alone)

**Print plate order**:
The canonical order of objects on the print plate: left-to-right, top-to-bottom, with each pattern layer listed directly after the gear body.

**Preset**:
A named, complete set of parameter values for the generator, stored in OpenSCAD parameter-set format.
_Avoid_: Profile, config

**Print plate 3MF**:
A 3MF file containing one named object per printable part and pattern layer, positioned on the print plate, listed in print plate order, and carrying each object's color.
_Avoid_: Proper 3MF
