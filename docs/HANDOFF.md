# HANDOFF — be-kadastraal-ov

- **Status**: `PUBLISHED_AND_UPDATED` (`v003` pushed to existing `origin/main`)
- **Updated**: `2026-12-31`
- **Release**: `v003` (`version.js` & `tools/test-profile.json` `checkedVersion: v003`)
- **Shell**: `calculator-kit v1.2` / locked `v1.1.0-shell` (`SHELL_VERIFIED: true`)
- **Law Spec**: `docs/LAW-SPEC.md` — `R0-VERIFIED` (`check-law-spec.mjs --require-r0-verified` PASS)
- **Test Profile**: `tools/test-profile.json` (`R219 confirmed v003`)
- **Hard Gates**: All 8/8 gates PASS via `run-all-gates.mjs be-kadastraal-ov` (`34` independent hand-calculated Oracles, `8` R230 checks, `0 error(s) / 0 warn(s)` stability-lint, all 5 CDP captures `validMetrics: true, overflow: false`)
- **Independent Jury 2.2 Audit**: **98 / 100 PASS** (R1, `0 P0 / 0 P1`; 1 cosmetic P2 note on `theme-color`)

## T1-URGENT #10 Remediation & v1.2 Upgrade Summary
- **Statutory Fix**: Corrected AY 2026 federal Kadastraal Inkomen (KI) indexation coefficient from erroneous `2.3000` (AY 2027) to enacted statutory **`2.2446`** (Art. 518 WIB 92 / FOD Financiën). At default Flanders KI `€1,000` + `1,000` opcentiemen, indexed KI is now `€2,245`, regional base (3.97%) is `€89.13`, and annual OV is `€980.43`.
- **Single-Source-of-Truth Upgrade**: Migrated to `calculator-kit v1.2` (`tools/calculator-kit/descriptor.json` -> auto-generated `calc.js` + `calc-descriptor.js`, 34 hand-calculated Oracles in `tools/oracles/compact.json` -> `index.json` + `r230-probes.json`, 4-locale UI `nl`/`fr`/`en`/`zh-TW`, standalone SHA-256 CSP `offline.html`).
- **GitHub Repository**: `https://github.com/peterkuo/be-kadastraal-ov` (`origin/main`)
