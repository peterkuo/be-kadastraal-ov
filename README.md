# BE Onroerende Voorheffing

A 100% local, offline-ready annual Belgian property tax (**Onroerende Voorheffing / Précompte Immobilier**) estimator for Flanders, Brussels, and Wallonia (`2025–2026`).

## Features

- **Federal KI indexation (`2025` & `2026`)**: Multiplies unindexed Kadastraal Inkomen (KI / RC) by `2.2446` (2025) or `2.3000` (2026) and rounds to the nearest euro per Art. 518 WIB 92.
- **Regional base rate + opcentiemen**: Applies `3.97%` in Flanders (`VLABEL`) or `1.25%` in Brussels (`989` agglomeration opcentiemen + commune) and Wallonia (province + commune), with municipal presets and custom editable opcentiemen.
- **Zero-rounding-drift integer-cent math**: Regional, provincial, and municipal portions sum identically to gross OV; reductions clamp cleanly so `net + reductions === gross`.
- **Household & property reductions**: Optional toggles for main residence (Jan 1), dependent children (`≥ 2`), modest home (`KI ≤ €745 → −25%`), disability, grandfathered Flanders E-peil (`< 1 Oct 2025` permits), and Brussels BE HOME bonus (`€160` in 2025 / `€164` in 2026).
- **A4 bill printout & 3-region benchmark**: Print-ready A4 assessment sheet (`@media print`) and live 3-region comparison table.
- **Bilingual Beta (`nl`, `en`)**: Language selector lives inside the `?` Help dialog; unsupported primary languages fall back to `en`.

## Privacy & offline use

All calculations run locally in your browser with zero external CDNs or server uploads. Open **?** to download a standalone offline HTML file (`Ctrl+S` / `⌘S`), share an estimate link, or check for updates when installed.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written under the pen name TaiOne.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
