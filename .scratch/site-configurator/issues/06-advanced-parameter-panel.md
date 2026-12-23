# 06: Advanced parameter panel

**What to build:** Collapsible Advanced sections mirroring the generator's Customizer groups for all remaining exposed parameters, generated from the parsed metadata and overlay, with compact number and select fields. `part` is replaced by the viewport tabs, `show_hardware` by the viewport toggle, and `curve_segments` lives under a Render section. Changes update the preview like main controls.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state

**Status:** ready-for-agent

- [ ] Every exposed Customizer parameter other than the viewport-owned ones is editable under the matching Advanced group.
- [ ] Advanced values initialize from the generator defaults, participate in URL state, and affect the rendered model.
- [ ] Render settings including curve_segments are available in a Render section.
- [ ] Collapsing and expanding Advanced groups works on desktop and preserves state.
