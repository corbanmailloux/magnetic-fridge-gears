# 02: Screw hardware in generator and assembly

**What to build:** The reference M3 pan-head screw (M3 × 16 mm) modeled as dummy hardware in the generator and rendered in the website assembly. It sits along the assembly axis: pan head seated in the mount's bottom screw-head pocket, shaft passing up through the center post clearance hole into the cap pilot hole. It is included as its own colored object in `part="assembly"` whenever hardware is shown, hidden when hardware is hidden, shown in the website Assembly view, and recognized by the 3MF naming helper as `screw (preview)`. Standard OpenSCAD compatibility is preserved; printable parts, print plate outputs, and existing defaults remain unchanged apart from the preview assembly gaining the screw object. Hidden screw-dimension parameters are documented.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Screw geometry is modeled in the generator with hidden parameters (head diameter and height, shaft diameter, length, pan-head profile) fitting the existing mount head pocket and cap pilot path; a design-rule assertion catches screw dimensions that cannot fit that pocket/hole path.
- [ ] `part="assembly"` includes the screw as a separate colored object when `show_hardware = true` and excludes it when false; lazy-union 3MF export shows it as its own object; existing printable outputs (`mount`, `cap`, `gear`, `print_plate`, and feature parts) are unchanged.
- [ ] The website Assembly view renders the screw when hardware is on, and the hardware toggle hint reflects bearing, magnets, and screw; the 3MF naming helper recognizes the screw preview color.
- [ ] Docs describe the modeled screw, its hidden parameters, and the hardware object names; verification covers standard OpenSCAD rendering, manifoldness of the screw object, naming-helper mapping, and the site assembly hardware toggle.
