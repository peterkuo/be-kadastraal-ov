# LAW-SPEC: Belgium 2026 Property Tax (Onroerende Voorheffing & Kadastraal Inkomen) (`be-kadastraal-ov`)

## 1. Metadata & Effective Window
- **App Slug**: `be-kadastraal-ov`
- **Jurisdiction**: Belgium (BE — Vlaamse Belastingdienst / VLABEL, Bruxelles Fiscalité, SPW Finances & FOD Financiën)
- **Statute / Scheme**: Art. 518 WIB 92 & Vlaamse Codex Fiscaliteit — 2026 Assessment Year KI Indexation Coefficient (2.2446), Regional Base Rates (Flanders 3.97%; Brussels & Wallonia 1.25%), Provincial/Municipal Opcentiemen, Modest Dwelling (−25% for KI ≤ €745), & Flanders Grandfathered E-peil Reduction
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); indexed KI rounded half-up to nearest integer EUR (Art. 518 WIB 92); tax amounts rounded half-up to 2 decimal places (`r2` / cents).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | FOD Financiën (Belgium) | Indexatiecoëfficiënt Kadastraal Inkomen Aanslagjaar 2026 (2,2446; Aanslagjaar 2027: 2,3000) | https://financien.belgium.be/nl/particulieren/woning/kadaster/kadastraal-inkomen |
| S2 | Vlaamse Belastingdienst (Vlaanderen.be) | Onroerende Voorheffing Vlaanderen — Basistarief 3,97%, Provinciale/Gemeentelijke Opcentiemen, Bescheiden Woning (−25%, KI ≤ €745) & E-peil | https://www.vlaanderen.be/belastingen-en-begroting/vlaamse-belastingen/onroerende-voorheffing |
| S3 | Bruxelles Fiscalité / SPW Finances | Précompte immobilier (1,25% taux de base régional + centimes additionnels provinciaux/agglomération/communaux) | https://fiscalite.brussels/fr/precompte-immobilier |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `region` | enum | `flanders` \| `brussels` \| `wallonia` | `flanders` | Belgian region determining statutory base rate (3.97% Flanders; 1.25% Brussels/Wallonia) and E-peil eligibility. |
| `baseKiEur` | money (EUR) | `0.00`..`100000.00` | `1000.00` | Unindexed 1975 Cadastral Income (*niet-geïndexeerd kadastraal inkomen*) in EUR (ungrouped, ≤ 2 decimal places). |
| `totalOpcentiemen` | integer | `0`..`10000` | `1000` | Combined provincial (or Brussels agglomeration) + municipal surcharges (*opcentiemen*; `100` opcentiemen = `+1×` regional base). |
| `modestHome` | enum | `no` \| `yes` | `no` | Main-residence modest home reduction (*bescheiden woning*): applies `−25%` of gross OV only when `0 < baseKiEur <= €745.00`. |
| `epcReductionPct` | enum | `0` \| `50` \| `100` | `0` | Flanders grandfathered E-peil energy reduction (building permit < 1 Oct 2025, 5 years): `50%` or `100%` of gross OV; `0%` in Brussels/Wallonia. |

### 3.2 Core Statutory Constants (Assessment Year 2026, S1, S2, S3)
1. **AY 2026 Federal KI Indexation Coefficient**: **`2.2446`** (`indexedKiEur = roundHalfUp(baseKiEur * 2.2446)` to nearest whole EUR).
2. **Regional Base Rates**:
   - **Flanders (Vlaanderen)**: **`3.97%`** (`397 / 10000`).
   - **Brussels (Brussel / Bruxelles)**: **`1.25%`** (`125 / 10000`).
   - **Wallonia (Wallonië / Wallonie)**: **`1.25%`** (`125 / 10000`).
3. **Gross Onroerende Voorheffing**: `grossOvEur = round2(regionalBaseEur * (100 + totalOpcentiemen) / 100)`; `localSurchargeEur = grossOvEur - regionalBaseEur`.
4. **Statutory Reductions (clamped so `totalReductionEur <= grossOvEur`)**:
   - **Flanders E-peil**: `region == 'flanders' ? round2(grossOvEur * epcReductionPct / 100) : 0`.
   - **Modest Home (`0 < baseKiEur <= €745.00`)**: `modestHome == 'yes' && isModestEligible ? min(grossOvEur - epcReductionEur, round2(grossOvEur * 25 / 100)) : 0`.
   - **Net OV Payable**: `totalOvEur = grossOvEur - totalReductionEur`; `monthlyEquivalentEur = round2(totalOvEur / 12)`.

### 3.3 Exact Calculation Algorithm
```text
indexedKiEur = roundHalfUp(baseKiEur * 2.2446)
regionalBaseEur = round2(indexedKiEur * regionBaseRate)
grossOvEur = round2(regionalBaseEur * (100 + totalOpcentiemen) / 100)
localSurchargeEur = grossOvEur - regionalBaseEur
epcReductionEur = (region == 'flanders') ? round2(grossOvEur * epcReductionPct / 100) : 0
isModestEligible = (baseKiEur > 0) && (baseKiEur <= 745.00)
modestReductionEur = (modestHome == 'yes' && isModestEligible) ? min(grossOvEur - epcReductionEur, round2(grossOvEur * 0.25)) : 0
totalReductionEur = epcReductionEur + modestReductionEur
totalOvEur = grossOvEur - totalReductionEur
monthlyEquivalentEur = round2(totalOvEur / 12)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Base KI €1,000 -> AY 2026 indexed KI €2,245 -> Flanders 3.97% base = €89.13)**: `baseKiEur=1000, indexedKiEur=2245, regionalBaseEur=89.13` (S1, S2).
2. **Case 2 (Base KI €1,000, 1,000 combined opcentiemen -> €89.13 × 11 = €980.43)**: `baseKiEur=1000, totalOpcentiemen=1000, totalOvEur=980.43` (S2).
3. **Case 3 (Modest dwelling Base KI €745 -> indexed KI €1,672 -> regional 3.97% = €66.38)**: `baseKiEur=745, indexedKiEur=1672, regionalBaseEur=66.38` (S1, S2).
4. **Case 4 (Base KI €1,500 -> indexed KI €3,367 -> regional 3.97% = €133.67)**: `baseKiEur=1500, indexedKiEur=3367, regionalBaseEur=133.67` (S1, S2).
5. **Case 5 (AY 2026 coefficient = 2.2446; Flanders standard base rate = 3.97%)**: `coeff2026=2.2446, flandersBaseRatePct=3.97` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Belgium Flanders AY 2026 Onroerende Voorheffing (KI indexation 2.2446, 3.97% base rate, opcentiemen multiplier) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (HIGH): calc.js assigns 2.3000 to taxYear 2026 and 2.2446 to 2025, yielding €2,300/€91.31/€1,004.41 vs LAW-SPEC AY 2026 €2,245/€89.13/€980.43. | S1, S2 |
| 2026-12-31 | antigravity-t1-remediation | `verified-enacted-in-force` | Fixed T1-URGENT AY 2026 KI indexation bug (2.3000 -> statutory 2.2446) and upgraded be-kadastraal-ov to calculator-kit v1.2 single-source-of-truth descriptor + 34 independent hand-calculated oracles on locked v1.1.0-shell; promoted LAW-SPEC to R0-VERIFIED. | S1, S2, S3 |
