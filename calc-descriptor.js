'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "be-kadastraal-ov",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "BE",
    "jurisdiction": "Belgium (FOD Financiën · VLABEL · Bruxelles Fiscalité · SPW Finances)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "FOD Financiën · Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances",
    "officialUrl": "https://www.vlaanderen.be/belastingen-en-begroting/vlaamse-belastingen/onroerende-voorheffing",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Brussels",
    "sources": [
      "FOD Financiën — Indexatiecoëfficiënt Kadastraal Inkomen Aanslagjaar 2026: 2,2446 (Art. 518 WIB 92; indexed KI rounded to nearest whole EUR).",
      "Vlaamse Belastingdienst (VLABEL) — Onroerende Voorheffing Vlaanderen: 3,97% regional base rate + provincial & municipal opcentiemen, 25% modest dwelling reduction (KI <= €745), and grandfathered 50%/100% E-peil reductions (permit < 1 Oct 2025).",
      "Bruxelles Fiscalité / SPW Finances — Précompte immobilier: 1,25% regional base rate + provincial/agglomeration & municipal opcentiemen."
    ],
    "exclusions": [
      "Does not model household-specific dependent child allowances, disability reductions, Brussels BE HOME flat occupant premium, or partial-year vacancy remissions.",
      "Does not cover commercial/industrial material & equipment (M&O) cadastral income rules."
    ],
    "assumptions": [
      "Indexed Kadastraal Inkomen (KI) is rounded half-up to the nearest integer EUR per Art. 518 WIB 92; all EUR tax outputs are rounded half-up to 2 decimal places (cents).",
      "Provincial (or Brussels agglomeration) and municipal opcentiemen are entered as a combined integer surcharge where 100 opcentiemen equals +1× the regional base tax."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "be-kadastraal-ov-ay2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "be2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "region",
      "type": "enum",
      "options": [
        "flanders",
        "brussels",
        "wallonia"
      ],
      "default": "flanders",
      "privacy": "private",
      "required": true
    },
    {
      "id": "baseKiEur",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "1000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "totalOpcentiemen",
      "type": "integer",
      "min": "0",
      "max": "10000",
      "default": "1000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "modestHome",
      "type": "enum",
      "options": [
        "no",
        "yes"
      ],
      "default": "no",
      "privacy": "private",
      "required": true
    },
    {
      "id": "epcReductionPct",
      "type": "enum",
      "options": [
        "0",
        "50",
        "100"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "be2026": {
      "zero": "0",
      "one": "1",
      "twelve": "12",
      "twentyFive": "25",
      "hundred": "100",
      "tenThousand": "10000",
      "oneMillion": "1000000",
      "kiIndexCoeff10k": "22446",
      "modestKiMaxCents": "74500",
      "validRegionTable": {
        "flanders": "1",
        "brussels": "1",
        "wallonia": "1"
      },
      "isFlandersTable": {
        "flanders": "1",
        "brussels": "0",
        "wallonia": "0"
      },
      "regionBaseBpsTable": {
        "flanders": "397",
        "brussels": "125",
        "wallonia": "125"
      },
      "validModestTable": {
        "no": "1",
        "yes": "1"
      },
      "isModestSelectedTable": {
        "no": "0",
        "yes": "1"
      },
      "validEpcTable": {
        "0": "1",
        "50": "1",
        "100": "1"
      },
      "epcPctNumTable": {
        "0": "0",
        "50": "50",
        "100": "100"
      }
    }
  },
  "nodes": [
    {
      "id": "regionValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validRegionTable",
        "$in.region"
      ]
    },
    {
      "id": "guardRegion",
      "op": "round.clamp",
      "args": [
        "$n.regionValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "region"
    },
    {
      "id": "guardBaseKi",
      "op": "round.clamp",
      "args": [
        "$in.baseKiEur"
      ],
      "hardMin": "0",
      "hardMax": "10000000",
      "errorField": "baseKiEur"
    },
    {
      "id": "guardOpcentiemen",
      "op": "round.clamp",
      "args": [
        "$in.totalOpcentiemen"
      ],
      "hardMin": "0",
      "hardMax": "10000",
      "errorField": "totalOpcentiemen"
    },
    {
      "id": "modestValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validModestTable",
        "$in.modestHome"
      ]
    },
    {
      "id": "guardModest",
      "op": "round.clamp",
      "args": [
        "$n.modestValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "modestHome"
    },
    {
      "id": "epcValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validEpcTable",
        "$in.epcReductionPct"
      ]
    },
    {
      "id": "guardEpc",
      "op": "round.clamp",
      "args": [
        "$n.epcValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "epcReductionPct"
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "indexedKiEur",
      "op": "math.mulDivRound",
      "args": [
        "$in.baseKiEur",
        "$p.kiIndexCoeff10k",
        "$p.oneMillion"
      ],
      "requires": [
        "$n.guardBaseKi"
      ]
    },
    {
      "id": "indexedKiCents",
      "op": "math.mul",
      "args": [
        "$n.indexedKiEur",
        "$p.hundred"
      ]
    },
    {
      "id": "baseRateBps",
      "op": "lookup.exact",
      "args": [
        "$p.regionBaseBpsTable",
        "$in.region"
      ],
      "requires": [
        "$n.guardRegion"
      ]
    },
    {
      "id": "regionalBaseEur",
      "op": "math.mulDivRound",
      "args": [
        "$n.indexedKiCents",
        "$n.baseRateBps",
        "$p.tenThousand"
      ]
    },
    {
      "id": "totalMultiplier",
      "op": "math.add",
      "args": [
        "$p.hundred",
        "$in.totalOpcentiemen"
      ],
      "requires": [
        "$n.guardOpcentiemen"
      ]
    },
    {
      "id": "grossOvEur",
      "op": "math.mulDivRound",
      "args": [
        "$n.regionalBaseEur",
        "$n.totalMultiplier",
        "$p.hundred"
      ]
    },
    {
      "id": "localSurchargeEur",
      "op": "math.sub",
      "args": [
        "$n.grossOvEur",
        "$n.regionalBaseEur"
      ]
    },
    {
      "id": "isFlandersNum",
      "op": "lookup.exact",
      "args": [
        "$p.isFlandersTable",
        "$in.region"
      ],
      "requires": [
        "$n.guardRegion"
      ]
    },
    {
      "id": "isFlanders",
      "op": "logic.eq",
      "args": [
        "$n.isFlandersNum",
        "$p.one"
      ]
    },
    {
      "id": "epcPctNum",
      "op": "lookup.exact",
      "args": [
        "$p.epcPctNumTable",
        "$in.epcReductionPct"
      ],
      "requires": [
        "$n.guardEpc"
      ]
    },
    {
      "id": "epcReductionRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossOvEur",
        "$n.epcPctNum",
        "$p.hundred"
      ]
    },
    {
      "id": "epcReductionEur",
      "op": "logic.if",
      "args": [
        "$n.isFlanders",
        "$n.epcReductionRaw",
        "$n.zeroVal"
      ]
    },
    {
      "id": "afterEpcEur",
      "op": "math.sub",
      "args": [
        "$n.grossOvEur",
        "$n.epcReductionEur"
      ]
    },
    {
      "id": "kiPositive",
      "op": "logic.gt",
      "args": [
        "$in.baseKiEur",
        "$p.zero"
      ],
      "requires": [
        "$n.guardBaseKi"
      ]
    },
    {
      "id": "kiWithinModestCap",
      "op": "logic.lte",
      "args": [
        "$in.baseKiEur",
        "$p.modestKiMaxCents"
      ],
      "requires": [
        "$n.guardBaseKi"
      ]
    },
    {
      "id": "isModestEligible",
      "op": "logic.and",
      "args": [
        "$n.kiPositive",
        "$n.kiWithinModestCap"
      ]
    },
    {
      "id": "modestSelectedNum",
      "op": "lookup.exact",
      "args": [
        "$p.isModestSelectedTable",
        "$in.modestHome"
      ],
      "requires": [
        "$n.guardModest"
      ]
    },
    {
      "id": "isModestSelected",
      "op": "logic.eq",
      "args": [
        "$n.modestSelectedNum",
        "$p.one"
      ]
    },
    {
      "id": "applyModest",
      "op": "logic.and",
      "args": [
        "$n.isModestSelected",
        "$n.isModestEligible"
      ]
    },
    {
      "id": "modestQuarterEur",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossOvEur",
        "$p.twentyFive",
        "$p.hundred"
      ]
    },
    {
      "id": "modestCappedEur",
      "op": "math.min",
      "args": [
        "$n.afterEpcEur",
        "$n.modestQuarterEur"
      ]
    },
    {
      "id": "modestReductionEur",
      "op": "logic.if",
      "args": [
        "$n.applyModest",
        "$n.modestCappedEur",
        "$n.zeroVal"
      ]
    },
    {
      "id": "totalReductionEur",
      "op": "math.add",
      "args": [
        "$n.epcReductionEur",
        "$n.modestReductionEur"
      ]
    },
    {
      "id": "totalOvEur",
      "op": "math.sub",
      "args": [
        "$n.grossOvEur",
        "$n.totalReductionEur"
      ]
    },
    {
      "id": "monthlyEquivalentEur",
      "op": "math.divRound",
      "args": [
        "$n.totalOvEur",
        "$p.twelve"
      ]
    }
  ],
  "outputs": [
    {
      "id": "totalOvEur",
      "ref": "$n.totalOvEur",
      "type": "money",
      "primary": true
    },
    {
      "id": "indexedKiEur",
      "ref": "$n.indexedKiEur",
      "type": "integer",
      "primary": false
    },
    {
      "id": "regionalBaseEur",
      "ref": "$n.regionalBaseEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "localSurchargeEur",
      "ref": "$n.localSurchargeEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "grossOvEur",
      "ref": "$n.grossOvEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalReductionEur",
      "ref": "$n.totalReductionEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "monthlyEquivalentEur",
      "ref": "$n.monthlyEquivalentEur",
      "type": "money",
      "primary": false
    },
    {
      "id": "isModestEligible",
      "ref": "$n.isModestEligible",
      "type": "boolean",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
