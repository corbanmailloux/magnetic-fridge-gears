# 08: Download 3MF button

**What to build:** The primary Download 3MF action wired to a full-quality print plate export for the current configuration. It uses the print plate 3MF pipeline, shows progress while generating, and names the file descriptively from the active features (for example magnetic_gear_print_plate_15t_rosette_crank.3mf).

**Blocked by:** 02 — Print plate 3MF export pipeline; 05 — Main parameter controls, live preview, and URL state

**Status:** ready-for-agent

- [ ] The Download 3MF button produces a valid print plate 3MF for the current configuration using full-detail quality regardless of the preview quality.
- [ ] The filename is descriptive and reflects gear teeth and active pattern, crank, and finger-hole features.
- [ ] Progress is shown while the export runs, and the file downloads without navigating away.
- [ ] Verified in Bambu Studio/Orca for a patterned gear with crank and custom colors.
