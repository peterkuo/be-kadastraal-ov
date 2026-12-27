'use strict';

// Belgian annual property tax (Onroerende Voorheffing / Précompte Immobilier) 2025-2026.
// Integer euro-cents and 1e-4 indexation math for zero rounding drift.
const LAW_META = Object.freeze({
  region: 'BE',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances',
  officialUrl: 'https://www.vlaanderen.be/onroerende-voorheffing'
});

const REGIONS = Object.freeze(['VL', 'BRU', 'WAL']);
const TAX_YEARS = Object.freeze([2025, 2026]);

const YEAR_PARAMS = Object.freeze({
  2025: {
    year: 2025,
    indexCoeff10k: 22446,      // 2.2446 federal KI indexation
    vlChildBaseCents: 859,     // €8.59 base per child before opcentiemen
    vlDisabilityBaseCents: 1718, // €17.18 base before opcentiemen
    bruBeHomeCents: 16000      // €160 BE HOME regional bonus
  },
  2026: {
    year: 2026,
    indexCoeff10k: 23000,      // 2.3000 federal KI indexation
    vlChildBaseCents: 880,     // €8.80 base per child before opcentiemen
    vlDisabilityBaseCents: 1760, // €17.60 base before opcentiemen
    bruBeHomeCents: 16400      // €164 BE HOME regional bonus
  }
});

const REGION_BASE_BPS = Object.freeze({
  VL: 397,  // 3.97% Flanders regional base rate
  BRU: 125, // 1.25% Brussels regional base rate
  WAL: 125  // 1.25% Wallonia regional base rate
});

const BRU_AGGLOM_OP100 = 98900; // Fixed 989 agglomeration opcentiemen in Brussels
const MODEST_KI_MAX_CENTS = 74500; // €745 unindexed KI ceiling for modest home reduction
const WAL_CHILD_CENTS = 12500;     // €125 flat per child (when >= 2 children)
const WAL_DISABILITY_CENTS = 25000; // €250 flat disability reduction

// Representative Belgian municipal presets (province/agglomeration + municipality opcentiemen in hundredths).
const MUNICIPALITIES = Object.freeze([
  { id: 'vl_antwerpen', region: 'VL', label: 'Antwerpen (Vlaanderen)', provOp100: 14533, gemOp100: 87200 },
  { id: 'vl_gent', region: 'VL', label: 'Gent (Oost-Vlaanderen)', provOp100: 14847, gemOp100: 103700 },
  { id: 'vl_leuven', region: 'VL', label: 'Leuven (Vlaams-Brabant)', provOp100: 19264, gemOp100: 85900 },
  { id: 'vl_brugge', region: 'VL', label: 'Brugge (West-Vlaanderen)', provOp100: 19861, gemOp100: 90000 },
  { id: 'vl_hasselt', region: 'VL', label: 'Hasselt (Limburg)', provOp100: 21527, gemOp100: 88800 },
  { id: 'bru_stad', region: 'BRU', label: 'Brussel-Stad / Bruxelles', provOp100: BRU_AGGLOM_OP100, gemOp100: 324000 },
  { id: 'bru_elsene', region: 'BRU', label: 'Elsene / Ixelles', provOp100: BRU_AGGLOM_OP100, gemOp100: 318000 },
  { id: 'bru_ukkel', region: 'BRU', label: 'Ukkel / Uccle', provOp100: BRU_AGGLOM_OP100, gemOp100: 244500 },
  { id: 'bru_anderlecht', region: 'BRU', label: 'Anderlecht', provOp100: BRU_AGGLOM_OP100, gemOp100: 385000 },
  { id: 'wal_namur', region: 'WAL', label: 'Namur / Namen', provOp100: 210000, gemOp100: 275000 },
  { id: 'wal_liege', region: 'WAL', label: 'Liège / Luik', provOp100: 235000, gemOp100: 280000 },
  { id: 'wal_wavre', region: 'WAL', label: 'Wavre / Waver (Brabant W.)', provOp100: 150000, gemOp100: 260000 },
  { id: 'wal_charleroi', region: 'WAL', label: 'Charleroi (Hainaut)', provOp100: 240000, gemOp100: 295000 }
]);

const DEFAULT_KI_CENTS = 125000; // €1,250 unindexed KI benchmark
const MAX_KI_CENTS = 10000000;   // €100,000 upper cap
const MAX_OP100 = 1000000;       // 10,000.00 opcentiemen upper cap

function parseIsoDateUtc(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return NaN;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const ms = Date.UTC(year, month - 1, day);
  const d = new Date(ms);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return NaN;
  }
  return ms;
}

function isLawReviewDue(now = new Date()) {
  const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtc >= dueMs;
}

function parseEuroInputToCents(raw, maxCents = MAX_KI_CENTS) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(maxCents, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[€\s]/g, '').trim();
  if (!cleaned) return 0;
  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    if (lastDot === -1 && /^\d{1,3}(,\d{3})+$/.test(cleaned)) {
      normalized = cleaned.replaceAll(',', '');
    } else {
      normalized = cleaned.replaceAll('.', '').replace(',', '.');
    }
  } else if (lastDot > lastComma) {
    const afterDot = cleaned.slice(lastDot + 1);
    if (afterDot.length === 3 && /^\d+$/.test(afterDot) && cleaned.indexOf('.') !== -1) {
      normalized = cleaned.replaceAll('.', '');
    } else {
      normalized = cleaned.replaceAll(',', '');
    }
  } else {
    normalized = cleaned.replace(',', '.');
  }
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(maxCents, Math.round(val * 100));
}

function parseOpcentiemenTo100(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(MAX_OP100, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/\s/g, '').replace(',', '.').trim();
  if (!cleaned) return 0;
  const val = Number.parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(MAX_OP100, Math.round(val * 100));
}

function findPreset(id) {
  return MUNICIPALITIES.find(m => m.id === id) || null;
}

function defaultPresetForRegion(region) {
  return MUNICIPALITIES.find(m => m.region === region) || MUNICIPALITIES[0];
}

function sanitizeOptions(input = {}) {
  const taxYear = Number(input.taxYear) === 2025 ? 2025 : 2026;
  const region = REGIONS.includes(input.region) ? input.region : 'VL';
  const preset = findPreset(input.cityId);
  const fallback = defaultPresetForRegion(region);

  const cityId = preset && preset.region === region ? preset.id : (input.cityId === 'custom' ? 'custom' : fallback.id);
  const provOp100 = region === 'BRU'
    ? BRU_AGGLOM_OP100
    : Math.max(0, Math.min(MAX_OP100, Math.round(Number(input.provOp100 ?? fallback.provOp100) || 0)));
  const gemOp100 = Math.max(0, Math.min(MAX_OP100, Math.round(Number(input.gemOp100 ?? fallback.gemOp100) || 0)));

  const kiCents = Math.max(0, Math.min(MAX_KI_CENTS, Math.round(Number(input.kiCents ?? DEFAULT_KI_CENTS) || 0)));
  const isOwnHome = input.isOwnHome === undefined ? true : Boolean(input.isOwnHome);
  const childrenCount = Math.max(0, Math.min(6, Math.round(Number(input.childrenCount) || 0)));
  const modestHome = Boolean(input.modestHome);
  const hasDisability = Boolean(input.hasDisability);
  const rawEnergy = Number(input.energyPct) || 0;
  const energyPct = region === 'VL' && (rawEnergy === 50 || rawEnergy === 100) ? rawEnergy : 0;
  const beHomeBonus = input.beHomeBonus === undefined ? true : Boolean(input.beHomeBonus);

  return {
    taxYear,
    region,
    cityId,
    provOp100,
    gemOp100,
    kiCents,
    isOwnHome,
    childrenCount,
    modestHome,
    hasDisability,
    energyPct,
    beHomeBonus
  };
}

function calculateOV(rawInput = {}) {
  const opts = sanitizeOptions(rawInput);
  const yearCfg = YEAR_PARAMS[opts.taxYear];
  const baseBps = REGION_BASE_BPS[opts.region];

  // Art. 518 WIB 92: indexed KI rounded to nearest integer euro.
  const indexedKiEuros = Math.round((opts.kiCents * yearCfg.indexCoeff10k) / 1000000);
  const indexedKiCents = indexedKiEuros * 100;

  // Regional base tax + provincial/agglomeration + municipal opcentiemen with zero cent drift.
  const regionalBaseCents = Math.round((indexedKiCents * baseBps) / 10000);
  const totalMultiplier10k = 10000 + opts.provOp100 + opts.gemOp100;
  const grossTaxCents = Math.round((regionalBaseCents * totalMultiplier10k) / 10000);
  const provincialCents = Math.round((regionalBaseCents * opts.provOp100) / 10000);
  const municipalCents = Math.max(0, grossTaxCents - regionalBaseCents - provincialCents);

  // Reductions (applied sequentially with clamp so sum(reductions) + net === grossTaxCents).
  let remaining = grossTaxCents;
  const take = rawCents => {
    const applied = Math.max(0, Math.min(remaining, Math.round(rawCents)));
    remaining -= applied;
    return applied;
  };

  // 1. Flanders E-peil (grandfathered permits < 1 Oct 2025)
  let energyReductionCents = 0;
  if (opts.region === 'VL' && opts.energyPct > 0 && grossTaxCents > 0) {
    energyReductionCents = take(Math.round((grossTaxCents * opts.energyPct) / 100));
  }

  // 2. Modest home (KI <= €745 & main residence) -> 25% across all 3 regions
  const modestEligible = opts.isOwnHome && opts.kiCents > 0 && opts.kiCents <= MODEST_KI_MAX_CENTS;
  let modestReductionCents = 0;
  if (opts.modestHome && modestEligible) {
    modestReductionCents = take(Math.round((grossTaxCents * 25) / 100));
  }

  // 3. Dependent children (>= 2 children domiciled on Jan 1)
  const childEligible = opts.isOwnHome && opts.childrenCount >= 2;
  let childReductionCents = 0;
  if (childEligible) {
    if (opts.region === 'VL') {
      const baseTotal = opts.childrenCount * yearCfg.vlChildBaseCents;
      childReductionCents = take(Math.round((baseTotal * totalMultiplier10k) / 10000));
    } else if (opts.region === 'BRU') {
      const pct = Math.min(100, opts.childrenCount * 10);
      childReductionCents = take(Math.round((grossTaxCents * pct) / 100));
    } else {
      childReductionCents = take(opts.childrenCount * WAL_CHILD_CENTS);
    }
  }

  // 4. Disability reduction
  let disabilityReductionCents = 0;
  if (opts.isOwnHome && opts.hasDisability) {
    if (opts.region === 'VL') {
      disabilityReductionCents = take(Math.round((yearCfg.vlDisabilityBaseCents * totalMultiplier10k) / 10000));
    } else if (opts.region === 'BRU') {
      disabilityReductionCents = take(Math.round((grossTaxCents * 20) / 100));
    } else {
      disabilityReductionCents = take(WAL_DISABILITY_CENTS);
    }
  }

  // 5. Brussels BE HOME regional occupant premium (€160 in 2025 / €164 in 2026)
  let beHomeReductionCents = 0;
  if (opts.region === 'BRU' && opts.isOwnHome && opts.beHomeBonus && grossTaxCents > 0) {
    beHomeReductionCents = take(yearCfg.bruBeHomeCents);
  }

  const totalReductionCents = energyReductionCents + modestReductionCents + childReductionCents + disabilityReductionCents + beHomeReductionCents;
  const netTaxCents = grossTaxCents - totalReductionCents;
  const monthlyCents = Math.round(netTaxCents / 12);
  const effectiveIndexedBps = indexedKiCents > 0 ? Math.round((netTaxCents * 10000) / indexedKiCents) : 0;
  const effectiveUnindexedBps = opts.kiCents > 0 ? Math.round((netTaxCents * 10000) / opts.kiCents) : 0;

  return {
    options: opts,
    indexCoeff10k: yearCfg.indexCoeff10k,
    baseBps,
    indexedKiEuros,
    indexedKiCents,
    regionalBaseCents,
    provincialCents,
    municipalCents,
    grossTaxCents,
    energyReductionCents,
    modestEligible,
    modestReductionCents,
    childEligible,
    childReductionCents,
    disabilityReductionCents,
    beHomeReductionCents,
    totalReductionCents,
    netTaxCents,
    monthlyCents,
    effectiveIndexedBps,
    effectiveUnindexedBps
  };
}

function compareBenchmarkRegions(rawInput = {}) {
  const opts = sanitizeOptions(rawInput);
  const benches = [
    { region: 'VL', cityId: 'vl_antwerpen' },
    { region: 'BRU', cityId: 'bru_stad' },
    { region: 'WAL', cityId: 'wal_namur' }
  ];
  return benches.map(b => {
    const preset = findPreset(b.cityId);
    const useCurrent = opts.region === b.region;
    return calculateOV({
      ...opts,
      region: b.region,
      cityId: useCurrent ? opts.cityId : preset.id,
      provOp100: useCurrent ? opts.provOp100 : preset.provOp100,
      gemOp100: useCurrent ? opts.gemOp100 : preset.gemOp100,
      energyPct: b.region === 'VL' ? opts.energyPct : 0
    });
  });
}

function encodeHashState(opts) {
  const clean = sanitizeOptions(opts);
  const params = new URLSearchParams();
  params.set('y', String(clean.taxYear));
  params.set('r', clean.region);
  params.set('c', clean.cityId);
  params.set('p', String(clean.provOp100));
  params.set('g', String(clean.gemOp100));
  params.set('ki', String(Math.round(clean.kiCents / 100)));
  if (!clean.isOwnHome) params.set('own', '0');
  if (clean.childrenCount > 0) params.set('ch', String(clean.childrenCount));
  if (clean.modestHome) params.set('mod', '1');
  if (clean.hasDisability) params.set('dis', '1');
  if (clean.energyPct > 0) params.set('ep', String(clean.energyPct));
  if (!clean.beHomeBonus) params.set('bh', '0');
  return '#' + params.toString();
}

function decodeHashState(hashStr) {
  const raw = String(hashStr || '').replace(/^#/, '').trim();
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('ki') && !params.has('r')) return null;
  const kiEuros = Number(params.get('ki'));
  const kiCents = Number.isFinite(kiEuros) && kiEuros >= 0
    ? Math.min(MAX_KI_CENTS, Math.round(kiEuros * 100))
    : DEFAULT_KI_CENTS;
  return sanitizeOptions({
    taxYear: Number(params.get('y')) || 2026,
    region: params.get('r') || 'VL',
    cityId: params.get('c') || 'vl_antwerpen',
    provOp100: params.has('p') ? Number(params.get('p')) : undefined,
    gemOp100: params.has('g') ? Number(params.get('g')) : undefined,
    kiCents,
    isOwnHome: params.get('own') !== '0',
    childrenCount: Number(params.get('ch')) || 0,
    modestHome: params.get('mod') === '1',
    hasDisability: params.get('dis') === '1',
    energyPct: Number(params.get('ep')) || 0,
    beHomeBonus: params.get('bh') !== '0'
  });
}

const calcApi = {
  LAW_META,
  REGIONS,
  TAX_YEARS,
  YEAR_PARAMS,
  REGION_BASE_BPS,
  BRU_AGGLOM_OP100,
  MODEST_KI_MAX_CENTS,
  MUNICIPALITIES,
  DEFAULT_KI_CENTS,
  MAX_KI_CENTS,
  MAX_OP100,
  parseIsoDateUtc,
  isLawReviewDue,
  parseEuroInputToCents,
  parseOpcentiemenTo100,
  findPreset,
  defaultPresetForRegion,
  sanitizeOptions,
  calculateOV,
  compareBenchmarkRegions,
  encodeHashState,
  decodeHashState
};

if (typeof module !== 'undefined' && typeof document === 'undefined') {
  module.exports = calcApi;
} else if (typeof window !== 'undefined') {
  window.beOvCalc = calcApi;
}
