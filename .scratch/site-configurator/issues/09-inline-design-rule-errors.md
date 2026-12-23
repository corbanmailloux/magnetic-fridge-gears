# 09: Inline design-rule error handling

**What to build:** When a parameter combination trips a generator design-rule assertion, show the assertion message in an inline error panel, keep the last valid model visible in the viewport, and disable the Download 3MF action until the configuration is valid again. Recovering a valid configuration clears the error and resumes rendering.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state; 08 — Download 3MF button

**Status:** ready-for-agent

- [ ] Invalid combinations (for example conflicting pattern, crank, or finger-hole constraints) show a readable inline error containing the generator's message.
- [ ] The last valid preview stays visible while invalid; Download 3MF is disabled.
- [ ] Fixing the parameters clears the error, re-enables download, and renders the new model.
- [ ] The app does not crash or hang on assertion failures.
