# 03: Cross-section view

**What to build:** A vertical mid-plane cross-section view of the assembly, cutting through the assembly axis and removing one half so the interior is visible — embedded magnets, bearing, screw, center post, gear back cutaways, cap interface, and optional crank/pattern/finger-hole features. It is available as a standard OpenSCAD `part="assembly_section"` output and as a Cross-section viewport tab in the site (alongside Assembly and Print plate), rendered through the WASM worker with per-part preview colors and solid cut faces. The site tab respects the hardware toggle, frames the cut face on reset, encodes `tab=cross-section` in the URL, and follows existing dark/responsive/accessibility behavior.

**Blocked by:** 02 — Screw hardware in generator and assembly

**Status:** ready-for-agent

- [ ] `part="assembly_section"` renders with standard OpenSCAD and lazy-union 3MF as separate colored objects; the cut plane passes vertically through the assembly axis, leaves solid capped cut faces, and clearly exposes the embedded magnets and other hardware when hardware is shown.
- [ ] The section includes bearing, magnets, and screw per `show_hardware`, mount/post, gear/pattern/finger holes, cap, and crank parts when enabled; existing part outputs and defaults remain unchanged; the known-parts list and unknown-part assertion include the new option.
- [ ] Site viewport adds a Cross-section tab; selecting it renders the section via WASM, updates URL state to `tab=cross-section`, supports reload and back/forward, hardware toggle, reset view framing on the cut face, keyboard/accessibility, dark theme, and phone layout; no console or runtime errors.
- [ ] Docs (root README part/output tables and site docs) document the new part option and view; parser fixture, URL/view tests, and browser smoke verification cover the new tab and two-tier rendering.
