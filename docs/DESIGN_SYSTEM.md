# Longtail Workspace design system

These standards apply to existing and future modules. Explicitly approved user preferences take priority. Preserve approved layouts, navigation, colors, dimensions and behavior.

## Existing visual tokens

- Primary brand blue: `#008EFA`. White surfaces and the existing light neutral backgrounds are the default.
- Hub tokens in `hub.html`: dark blue `#006fc7`, text `#172638`, muted text `#61748b`, border `#dce8f4`, background `#f6f9fd`.
- Persian typography uses Vazirmatn with Tahoma and sans-serif fallbacks. Use clear hierarchy, readable contrast and comfortable line spacing. Isolate English identifiers, URLs and codes in LTR text without changing values or leading zeros.
- Use existing spacing patterns of 8, 12, 16, 18 and 24 px as appropriate. Common control corner radii are 9–10 px; panels use 14–16 px. Reuse existing shared components before introducing new variants.

## Approved exceptions and semantic colors

The five Contract Review summary cards are informational and must retain their existing dimensions, layout, text, typography, radius and exact colors. In order, their existing backgrounds are `#dceeff`, `#d8f0df`, `#e8def9`, `#fde5d5`, and `#f9dce7`. Do not add icons, descriptions, hover effects or actions.

Use green for successful operations, yellow for warnings and manual review, soft red for failures, and blue for primary actions and information. Merchant Matching's existing manual-review color is yellow (`#fff9e8`); retain its approved status palette. Communicate meaning with text as well as color.

## Components and interaction

- Keep the shared task header from `public/task-header.css`: logo on the left, English title on the right, white surface and blue top border. Back, Guide and Settings have matching vertical icon-and-label controls. Preserve task-specific controls and navigation state.
- Primary actions use blue; supporting actions use white surfaces with a subtle border. Use legible labels, a consistent height and visible keyboard focus. Icon-only actions need accessible names and tooltips.
- Give every field a persistent label. Inputs and selectors should use the existing 42 px control pattern, white backgrounds and visible focus. Group filters, saved presets and selection controls. Show active filters and distinguish fixed rules from optional filters.
- Tables should support clear headings, readable rows, selection feedback, sticky headers and horizontal scrolling when needed. Preserve RTL alignment and isolate LTR values.
- Dialogs explain the action, affected records and destination when relevant, include cancellation, and never claim success before completion. Use clear Persian feedback for loading, empty, warning and error states.
- Guide text should explain implemented user workflows in practical Persian. Administrative material requires server-side authorization and must not appear in unrestricted client resources.
- Support keyboard navigation, visible focus, responsive laptop layouts and adequate text contrast, targeting WCAG AA where applicable. Do not rely on color alone.

## Verification

For UI changes inspect the rendered application when available. Check relevant desktop and smaller window layouts, readability, direction, controls, loading and error states, navigation and preservation of existing approved designs. Do not report unverified visual checks as completed.
