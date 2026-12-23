# 04: Exploded view

**What to build:** An exploded assembly view stacked along the vertical assembly axis to clarify assembly order: screw below the mount, mount (with magnets separated from their pockets), bearing, gear, cap, and crank parts aligned on their axes, with clear vertical gaps so each component is distinguishable. It is available as a standard OpenSCAD `part="assembly_exploded"` output and as an Exploded viewport tab in the site, rendered through the WASM worker with per-part preview colors; it respects the hardware toggle and all enabled features, frames the stack on reset, encodes `tab=exploded` in the URL, and follows dark/responsive/accessibility behavior.

**Blocked by:** 02 — Screw hardware in generator and assembly

**Status:** ready-for-agent

- [ ] `part="assembly_exploded"` renders with standard OpenSCAD and lazy-union 3MF as separate colored objects; components are stacked in assembly order along the vertical axis with visible gaps and no overlapping geometry; includes screw/bearing/magnets when hardware is shown, crank parts when enabled, and reflects pattern/finger-hole features.
- [ ] Existing part outputs and defaults remain unchanged; the known-parts list and unknown-part assertion include the new option; part offsets keep components aligned on the assembly axis with crank parts on the crank axis.
- [ ] Site viewport adds an Exploded tab; selecting it renders the exploded model via WASM, updates URL state to `tab=exploded`, supports reload and back/forward, hardware toggle, reset view framing the full stack, keyboard/accessibility, dark theme, and phone layout; no console or runtime errors.
- [ ] Docs (root README part/output tables, assembly/hardware docs, site docs) document the new part option and view; parser fixture, URL/view tests, and browser smoke verification cover the new tab and two-tier rendering.
