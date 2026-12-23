# 04: Print plate tab and part highlighting

**What to build:** Assembly and Print plate tabs in the viewport. The Print plate tab renders the current print plate on a virtual build bed with a 10 mm grid and soft ground shadow; hovering or clicking a part highlights it and shows its print plate 3MF object name. The hardware toggle applies only to the Assembly tab.

**Blocked by:** 02 — Print plate 3MF export pipeline; 03 — Site shell and Assembly viewport

**Status:** ready-for-agent

- [ ] Switching tabs changes the viewport between the colored assembly and the print plate; the selected tab is reflected in URL state.
- [ ] Print plate view shows the virtual bed, 10 mm grid, and soft shadows; parts appear in their print-ready orientations.
- [ ] Hovering or clicking a part highlights it and displays its 3MF object name (for example gear - 15 teeth, pattern 1, crank handle).
- [ ] The hardware toggle is only available and effective in the Assembly tab.
