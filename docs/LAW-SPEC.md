# LAW-SPEC: Belgium Flanders 2026 Property Tax (Onroerende Voorheffing & Kadastraal Inkomen) (`be-kadastraal-ov`)

## 1. Metadata & Effective Window
- **App Slug**: `be-kadastraal-ov`
- **Jurisdiction**: Belgium (BE — Vlaamse Belastingdienst / VLABEL & FOD Financiën)
- **Statute / Scheme**: Vlaamse Codex Fiscaliteit — 2026 Assessment Year KI Indexation Coefficient (2.2446), Flanders Regional Base Rate (3.97%), & Provincial/Municipal Opcentiemen
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); indexed KI rounded to nearest integer EUR, tax rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | FOD Financiën (Belgium) | Indexatiecoëfficiënt Kadastraal Inkomen Aanslagjaar 2026 (2,2446; Aanslagjaar 2027: 2,3000) | https://financien.belgium.be/nl/particulieren/woning/kadaster/kadastraal-inkomen |
| S2 | Vlaamse Belastingdienst (Vlaanderen.be) | Onroerende Voorheffing Vlaanderen — Basistarief 3,97% & Provinciale/Gemeentelijke Opcentiemen | https://www.vlaanderen.be/belastingen-en-begroting/vlaamse-belastingen/onroerende-voorheffing |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `baseKiEur` | number | `> 0` | `1000` | Unindexed 1975 Cadastral Income (*niet-geïndexeerd kadastraal inkomen*) in EUR. |
| `totalOpcentiemen` | number | `>= 0` | `1000` | Combined provincial + municipal surcharges (*opcentiemen*; `100` opcentiemen = `+1×` regional base). |

### 3.2 Core Statutory Constants (Assessment Year 2026, S1, S2)
1. **AY 2026 KI Indexation Coefficient**: **`2.2446`** (`indexedKi = round(baseKiEur * 2.2446)`).
2. **Flanders Regional Base Rate**: **`3.97%`** (`regionalBase = round2(indexedKi * 0.0397)`).
3. **Total Onroerende Voorheffing**: `round2(regionalBase * (1 + totalOpcentiemen / 100))`.

### 3.3 Exact Calculation Algorithm
```text
indexedKiEur = round(baseKiEur * 2.2446)
regionalBaseEur = round2(indexedKiEur * 0.0397)
totalOvEur = round2(regionalBaseEur * (1 + totalOpcentiemen / 100))
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Base KI €1,000 -> AY 2026 indexed KI €2,245 -> Flanders 3.97% base = €89.13)**: `baseKiEur=1000, indexedKiEur=2245, regionalBaseEur=89.13` (S1, S2).
2. **Case 2 (Base KI €1,000, 1,000 combined opcentiemen -> €89.13 × 11 = €980.43)**: `baseKiEur=1000, totalOpcentiemen=1000, totalOvEur=980.43` (S2).
3. **Case 3 (Modest dwelling Base KI €745 -> indexed KI €1,672 -> regional 3.97% = €66.38)**: `baseKiEur=745, indexedKiEur=1672, regionalBaseEur=66.38` (S1, S2).
4. **Case 4 (Base KI €1,500 -> indexed KI €3,367 -> regional 3.97% = €133.67)**: `baseKiEur=1500, indexedKiEur=3367, regionalBaseEur=133.67` (S1, S2).
5. **Case 5 (AY 2026 coefficient = 2.2446; Flanders standard base rate = 3.97%)**: `coeff2026=2.2446, flandersBaseRatePct=3.97` (S1, S2).

## 5. Uncertainties & Open Questions
- Runtime audit (`MISMATCH`, `HIGH`): `calc.js` (lines 17-31, 126) and `app.js` (line 34) assign `2.3000` (`23000`) to default `taxYear: 2026` and `2.2446` (`22446`) to `2025`, producing `€2,300` indexed KI, `€91.31` Flanders 3.97% base, and `€1,004.41` OV at KI `€1,000` + `1,000` opcentiemen vs LAW-SPEC AY 2026 `€2,245`, `€89.13`, and `€980.43`.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Belgium Flanders AY 2026 Onroerende Voorheffing (KI indexation 2.2446, 3.97% base rate, opcentiemen multiplier) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (HIGH): calc.js assigns 2.3000 to taxYear 2026 and 2.2446 to 2025, yielding €2,300/€91.31/€1,004.41 vs LAW-SPEC AY 2026 €2,245/€89.13/€980.43. | S1, S2 |
