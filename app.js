'use strict';

(() => {
  const {
    LAW_META,
    YEAR_PARAMS,
    MUNICIPALITIES,
    DEFAULT_KI_CENTS,
    MAX_KI_CENTS,
    BRU_AGGLOM_OP100,
    MODEST_KI_MAX_CENTS,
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
  } = window.beOvCalc;

  const STORAGE_KEY = 'be-kadastraal-ov.state.v1';
  const LANG_KEY = 'be-kadastraal-ov.language';
  const el = id => document.getElementById(id);

  const fatalBanner = el('fatalBanner');
  const showFatal = () => { if (fatalBanner) fatalBanner.hidden = false; };
  window.addEventListener('error', showFatal);
  window.addEventListener('unhandledrejection', showFatal);
  el('fatalRecoverBtn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LANG_KEY); } catch {}
    state = sanitizeOptions({ taxYear: 2026, region: 'VL', cityId: 'vl_antwerpen', kiCents: DEFAULT_KI_CENTS });
    choice = undefined;
    syncInputs();
    translate();
    if (fatalBanner) fatalBanner.hidden = true;
  });

  function loadState() {
    const fromHash = decodeHashState(location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitizeOptions(JSON.parse(raw));
    } catch {}
    return sanitizeOptions({ taxYear: 2026, region: 'VL', cityId: 'vl_antwerpen', kiCents: DEFAULT_KI_CENTS });
  }

  function clearUrlHash() {
    if (location.hash && location.protocol !== 'file:' && history.replaceState) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    }
  }

  function saveState(st) {
    clearUrlHash();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch {}
  }

  let state = loadState();
  let toastTimer = 0;
  let undoHandler = null;

  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  function showToast(message, options = {}) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoHandler = typeof options.onUndo === 'function' ? options.onUndo : null;
    toastText.textContent = String(message ?? '');
    if (toastUndo) toastUndo.hidden = !undoHandler;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    const ms = options.durationMs ?? (undoHandler ? 4200 : 1900);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoHandler = null;
      if (toastUndo) toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, ms);
  }

  toastUndo?.addEventListener('click', () => {
    if (!undoHandler) return;
    const fn = undoHandler;
    undoHandler = null;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    if (toastUndo) toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    fn();
  });

  // Language setup (R127: #language inside dialog)
  const language = el('language');
  const dialog = document.querySelector('dialog');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
  el('version').textContent = RELEASE;
  const activeVersionEl = el('activeVersion');
  if (activeVersionEl) activeVersionEl.textContent = RELEASE;

  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function t() {
    return messages[currentLang()] || messages.en;
  }

  function formatEuro(cents, decimals = 2) {
    const code = currentLang();
    const num = Math.round(cents) / 100;
    try {
      return '€ ' + new Intl.NumberFormat(code === 'nl' ? 'nl-BE' : 'en-IE', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(num);
    } catch {
      return '€ ' + num.toFixed(decimals);
    }
  }

  function formatOp(op100) {
    const val = op100 / 100;
    return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/0$/, '');
  }

  function formatPctBps(bps) {
    const pct = bps / 100;
    return pct.toFixed(2) + '%';
  }

  function regionLabel(region, dict) {
    if (region === 'BRU') return dict.regionBRU;
    if (region === 'WAL') return dict.regionWAL;
    return dict.regionVL;
  }

  function populateCities() {
    const select = el('citySelect');
    const dict = t();
    if (!select) return;
    const list = MUNICIPALITIES.filter(m => m.region === state.region);
    select.replaceChildren();
    for (const m of list) {
      select.add(new Option(m.label, m.id));
    }
    select.add(new Option(dict.customCityOpt, 'custom'));
    select.value = state.cityId;
  }

  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    language.options[0].textContent = dict.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', dict.language);
    el('help').setAttribute('aria-label', dict.help);
    el('close').setAttribute('aria-label', dict.close);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(dict, key)) node.textContent = dict[key];
    }
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'be-kadastraal-ov', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    populateCities();
    render();
  }

  language.addEventListener('change', () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  });
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  el('help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  window.isSafeToReload = () => {
    const tag = document.activeElement?.tagName;
    return tag !== 'INPUT' && tag !== 'SELECT';
  };

  // Review due banner check (R130: Date.UTC vs LAW_META.reviewDue)
  const reviewWarning = el('reviewWarning');
  if (reviewWarning) {
    reviewWarning.hidden = !isLawReviewDue(new Date());
  }

  // Mobile Tabs
  const workspace = document.querySelector('.workspace');
  const tabEstimate = el('tabEstimate');
  const tabBreakdown = el('tabBreakdown');
  function setMobileTab(tabKey) {
    const isBreak = tabKey === 'breakdown';
    workspace?.setAttribute('data-mobile-tab', isBreak ? 'breakdown' : 'estimate');
    tabEstimate?.setAttribute('aria-selected', isBreak ? 'false' : 'true');
    tabBreakdown?.setAttribute('aria-selected', isBreak ? 'true' : 'false');
  }
  tabEstimate?.addEventListener('click', () => setMobileTab('estimate'));
  tabBreakdown?.addEventListener('click', () => setMobileTab('breakdown'));

  const kiInput = el('kiInput');
  const kiRange = el('kiRange');
  const provOpInput = el('provOpInput');
  const gemOpInput = el('gemOpInput');

  function syncInputs() {
    const kiEuros = Math.round(state.kiCents / 100);
    if (kiInput) kiInput.value = kiEuros > 0 ? String(kiEuros) : '';
    if (kiRange) kiRange.value = String(Math.max(300, Math.min(4000, kiEuros || 300)));
    if (provOpInput) {
      provOpInput.value = formatOp(state.provOp100);
      provOpInput.readOnly = state.region === 'BRU';
    }
    if (gemOpInput) gemOpInput.value = formatOp(state.gemOp100);
    populateCities();

    el('ownHomeCheck').checked = state.isOwnHome;
    el('childCountOut').textContent = String(state.childrenCount);
    el('modestCheck').checked = state.modestHome;
    el('disabilityCheck').checked = state.hasDisability;
    el('energySelect').value = String(state.energyPct);
    el('beHomeCheck').checked = state.beHomeBonus;

    el('energyField').hidden = state.region !== 'VL';
    el('beHomeField').hidden = state.region !== 'BRU';
    el('modestCheck').disabled = !state.isOwnHome;
    el('disabilityCheck').disabled = !state.isOwnHome;
    el('beHomeCheck').disabled = !state.isOwnHome;
    el('childDown').disabled = !state.isOwnHome || state.childrenCount <= 0;
    el('childUp').disabled = !state.isOwnHome || state.childrenCount >= 6;
  }

  el('year2026').addEventListener('click', () => {
    state.taxYear = 2026;
    saveState(state);
    render();
  });
  el('year2025').addEventListener('click', () => {
    state.taxYear = 2025;
    saveState(state);
    render();
  });

  function switchRegion(region) {
    const preset = defaultPresetForRegion(region);
    state = sanitizeOptions({
      ...state,
      region,
      cityId: preset.id,
      provOp100: preset.provOp100,
      gemOp100: preset.gemOp100,
      energyPct: region === 'VL' ? state.energyPct : 0
    });
    saveState(state);
    syncInputs();
    render();
  }

  el('regVL').addEventListener('click', () => switchRegion('VL'));
  el('regBRU').addEventListener('click', () => switchRegion('BRU'));
  el('regWAL').addEventListener('click', () => switchRegion('WAL'));

  kiInput.addEventListener('input', () => {
    if (!validPrice()) return;
    state.kiCents = parseEuroInputToCents(kiInput.value, MAX_KI_CENTS);
    const euros = Math.round(state.kiCents / 100);
    kiRange.value = String(Math.max(300, Math.min(4000, euros || 300)));
    saveState(state);
    render();
  });

  kiRange.addEventListener('input', () => {
    state.kiCents = Math.round(Number(kiRange.value) * 100);
    kiInput.value = String(Math.round(state.kiCents / 100));
    saveState(state);
    render();
  });

  function stepKi(deltaCents) {
    state.kiCents = Math.max(0, Math.min(MAX_KI_CENTS, state.kiCents + deltaCents));
    saveState(state);
    syncInputs();
    render();
  }

  el('kiDown').addEventListener('click', () => stepKi(-10000));
  el('kiUp').addEventListener('click', () => stepKi(10000));

  for (const chip of document.querySelectorAll('.ki-chip')) {
    chip.addEventListener('click', () => {
      state.kiCents = Number(chip.dataset.ki) * 100;
      saveState(state);
      syncInputs();
      render();
    });
  }

  el('citySelect').addEventListener('change', e => {
    const val = e.target.value;
    const preset = findPreset(val);
    if (preset) {
      state.cityId = preset.id;
      state.provOp100 = preset.provOp100;
      state.gemOp100 = preset.gemOp100;
    } else {
      state.cityId = 'custom';
    }
    saveState(state);
    syncInputs();
    render();
  });

  provOpInput.addEventListener('input', () => {
    if (state.region === 'BRU') return;
    state.provOp100 = parseOpcentiemenTo100(provOpInput.value);
    state.cityId = 'custom';
    el('citySelect').value = 'custom';
    saveState(state);
    render();
  });

  gemOpInput.addEventListener('input', () => {
    state.gemOp100 = parseOpcentiemenTo100(gemOpInput.value);
    state.cityId = 'custom';
    el('citySelect').value = 'custom';
    saveState(state);
    render();
  });

  el('ownHomeCheck').addEventListener('change', e => {
    state.isOwnHome = Boolean(e.target.checked);
    saveState(state);
    syncInputs();
    render();
  });

  el('childDown').addEventListener('click', () => {
    if (!state.isOwnHome) return;
    state.childrenCount = Math.max(0, state.childrenCount - 1);
    saveState(state);
    syncInputs();
    render();
  });

  el('childUp').addEventListener('click', () => {
    if (!state.isOwnHome) return;
    state.childrenCount = Math.min(6, state.childrenCount + 1);
    saveState(state);
    syncInputs();
    render();
  });

  el('modestCheck').addEventListener('change', e => {
    state.modestHome = Boolean(e.target.checked);
    saveState(state);
    render();
  });

  el('disabilityCheck').addEventListener('change', e => {
    state.hasDisability = Boolean(e.target.checked);
    saveState(state);
    render();
  });

  el('energySelect').addEventListener('change', e => {
    state.energyPct = Number(e.target.value) || 0;
    saveState(state);
    render();
  });

  el('beHomeCheck').addEventListener('change', e => {
    state.beHomeBonus = Boolean(e.target.checked);
    saveState(state);
    render();
  });

  el('sampleBtn').addEventListener('click', () => {
    const prev = sanitizeOptions(state);
    const detailsEl = el('reductionsDetails');
    const wasOpen = Boolean(detailsEl?.open);
    state = sanitizeOptions({
      taxYear: 2026,
      region: 'VL',
      cityId: 'vl_gent',
      provOp100: 14847,
      gemOp100: 103700,
      kiCents: 115000,
      isOwnHome: true,
      childrenCount: 2,
      modestHome: false,
      hasDisability: false,
      energyPct: 0,
      beHomeBonus: true
    });
    if (detailsEl) detailsEl.open = true;
    saveState(state);
    syncInputs();
    render();
    showToast(t().sampleLoaded, {
      onUndo: () => {
        state = prev;
        if (detailsEl) detailsEl.open = wasOpen;
        saveState(state);
        syncInputs();
        render();
        showToast(t().restored);
      }
    });
  });

  el('resetBtn').addEventListener('click', () => {
    const prev = sanitizeOptions(state);
    state = sanitizeOptions({
      taxYear: 2026,
      region: 'VL',
      cityId: 'vl_antwerpen',
      provOp100: 14533,
      gemOp100: 87200,
      kiCents: DEFAULT_KI_CENTS,
      isOwnHome: true,
      childrenCount: 0,
      modestHome: false,
      hasDisability: false,
      energyPct: 0,
      beHomeBonus: true
    });
    saveState(state);
    syncInputs();
    render();
    showToast(t().resetDone, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputs();
        render();
        showToast(t().restored);
      }
    });
  });

  async function doShare() {
    const dict = t();
    const res = calculateOV(state);
    const baseUrl = /^https?:$/.test(location.protocol)
      ? location.origin + location.pathname
      : 'https://peterkuo.github.io/be-kadastraal-ov/';
    const hash = encodeHashState(state);
    const shareUrl = baseUrl + hash;
    const summary = `${dict.appTitle} (${state.taxYear} · ${regionLabel(state.region, dict)} · KI ${formatEuro(state.kiCents, 0)}): ${formatEuro(res.netTaxCents)} ${dict.perYearSuffix}`;
    if (location.protocol !== 'file:' && history.replaceState) {
      try { history.replaceState(null, '', hash); } catch {}
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: dict.appTitle, text: summary, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(`${summary}\n${shareUrl}`);
        showToast(dict.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = `${summary}\n${shareUrl}`;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? dict.shareCopied : dict.shareFailed);
    } catch {
      showToast(dict.shareFailed);
    }
  }

  el('shareBtn').addEventListener('click', doShare);

  el('printBtn').addEventListener('click', () => {
    showToast(t().printToast);
    if (typeof window.print === 'function') {
      try { window.print(); } catch {}
    }
  });

  function renderBar(res) {
    const svg = el('breakdownSvg');
    if (!svg) return;
    const ns = 'http://www.w3.org/2000/svg';
    const W = 480;
    const H = 18;
    const total = Math.max(1, res.grossTaxCents);

    // Split net shares proportionally for visual bar, plus saved portion at the right end.
    const netRatio = res.netTaxCents / total;
    const segs = [
      { w: (res.regionalBaseCents / total) * netRatio * W, fill: '#2e6b52' },
      { w: (res.provincialCents / total) * netRatio * W, fill: '#8b6523' },
      { w: (res.municipalCents / total) * netRatio * W, fill: '#9e3d35' },
      { w: (res.totalReductionCents / total) * W, fill: '#b8d7c3' }
    ];

    const nodes = [];
    let x = 0;
    for (const s of segs) {
      if (s.w <= 0.2) continue;
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', x.toFixed(1));
      rect.setAttribute('y', '0');
      rect.setAttribute('width', Math.max(1, s.w).toFixed(1));
      rect.setAttribute('height', String(H));
      rect.setAttribute('fill', s.fill);
      nodes.push(rect);
      x += s.w;
    }
    svg.replaceChildren(...nodes);
  }

  function makeRow(label, formula, amount, rowClass = '') {
    const tr = document.createElement('tr');
    if (rowClass) tr.className = rowClass;
    const td1 = document.createElement('td');
    td1.textContent = label;
    const td2 = document.createElement('td');
    td2.textContent = formula;
    const td3 = document.createElement('td');
    td3.className = 'num';
    td3.setAttribute('dir', 'ltr');
    td3.textContent = amount;
    tr.append(td1, td2, td3);
    return tr;
  }

// Validate the complete amount before parsing, saving or sharing it.
function validPrice() {
  const input = document.getElementById('kiInput');
  const raw = input.value.trim();
  const valid = /^(?:\d+(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?)$/.test(raw);
  if (input.getAttribute('aria-invalid') === String(!valid)) return valid;
  input.setAttribute('aria-invalid', String(!valid));
  input.style.outline = valid ? '' : '2px solid currentColor';
  let hint = document.getElementById('amountFormatHint');
  if (!hint) {
    hint = document.createElement('small');
    hint.id = 'amountFormatHint';
    hint.setAttribute('role', 'alert');
    hint.textContent = '⚠ 1234,56';
    input.parentElement.after(hint);
    input.setAttribute('aria-errormessage', hint.id);
  }
  hint.hidden = valid;
  for (const node of document.querySelectorAll('#panelResult, #panelBreakdown, #indexedKiEcho')) {
    if (valid) node.style.removeProperty('display');
    else node.style.setProperty('display', 'none', 'important');
  }
  for (const button of document.querySelectorAll('#shareBtn, #printBtn, #tabBreakdown')) button.disabled = !valid;
  return valid;
}

  function render() {
  if (!validPrice()) return;
    const dict = t();
    const res = calculateOV(state);
    const coeffStr = (res.indexCoeff10k / 10000).toFixed(4);

    el('year2026').setAttribute('aria-pressed', state.taxYear === 2026 ? 'true' : 'false');
    el('year2025').setAttribute('aria-pressed', state.taxYear === 2025 ? 'true' : 'false');
    el('regVL').setAttribute('aria-pressed', state.region === 'VL' ? 'true' : 'false');
    el('regBRU').setAttribute('aria-pressed', state.region === 'BRU' ? 'true' : 'false');
    el('regWAL').setAttribute('aria-pressed', state.region === 'WAL' ? 'true' : 'false');

    const provLbl = el('provOpLabelEl');
    if (provLbl) {
      provLbl.textContent = state.region === 'BRU' ? dict.bruAgglomLabel : dict.provOpLabel;
    }

    el('indexedKiEcho').textContent = dict.indexedEcho
      .replace('{val}', formatEuro(res.indexedKiCents, 0))
      .replace('{coeff}', coeffStr);

    const activeKiEuros = Math.round(state.kiCents / 100);
    for (const chip of document.querySelectorAll('.ki-chip')) {
      chip.classList.toggle('is-active', Number(chip.dataset.ki) === activeKiEuros);
    }

    const chHint = el('childrenHint');
    if (state.childrenCount === 1 && state.isOwnHome) {
      chHint.hidden = false;
      chHint.textContent = dict.childrenHintOne;
    } else if (state.childrenCount >= 2 && state.isOwnHome) {
      chHint.hidden = false;
      chHint.textContent = dict.childrenHintActive;
    } else {
      chHint.hidden = true;
    }

    const modHint = el('modestHint');
    if (modHint) {
      modHint.hidden = !(state.modestHome && state.kiCents > MODEST_KI_MAX_CENTS);
    }

    const redBadge = el('reductionBadge');
    if (redBadge) {
      redBadge.hidden = res.totalReductionCents <= 0;
      redBadge.textContent = '−' + formatEuro(res.totalReductionCents);
    }

    el('ratePill').textContent = `${regionLabel(state.region, dict)} · ${formatPctBps(res.baseBps)}`;
    el('netOvOutput').textContent = formatEuro(res.netTaxCents);
    el('monthlyMeta').textContent = dict.monthlyMeta
      .replace('{monthly}', formatEuro(res.monthlyCents))
      .replace('{effIdx}', formatPctBps(res.effectiveIndexedBps));

    el('kpiIndexedKi').textContent = formatEuro(res.indexedKiCents, 0);
    el('kpiRegional').textContent = formatEuro(res.regionalBaseCents);
    el('kpiLocalOps').textContent = formatEuro(res.provincialCents + res.municipalCents);
    el('kpiReductions').textContent = res.totalReductionCents > 0
      ? '−' + formatEuro(res.totalReductionCents)
      : formatEuro(0);

    el('legSavedWrap').hidden = res.totalReductionCents <= 0;
    renderBar(res);

    // 2026 vs 2025 comparison badge
    const otherYear = state.taxYear === 2026 ? 2025 : 2026;
    const altRes = calculateOV({ ...state, taxYear: otherYear });
    const diff26vs25 = (state.taxYear === 2026 ? res.netTaxCents - altRes.netTaxCents : altRes.netTaxCents - res.netTaxCents);
    const base25 = state.taxYear === 2025 ? res.netTaxCents : altRes.netTaxCents;
    const pctDiff = base25 > 0 ? ((diff26vs25 / base25) * 100).toFixed(2) : '0.00';
    const sign = diff26vs25 >= 0 ? '+' : '';
    el('yearDeltaNote').textContent = dict.yearDeltaNote
      .replace('{delta}', `${sign}${formatEuro(diff26vs25)}`)
      .replace('{pct}', `${sign}${pctDiff}%`);

    // Assessment bill rows
    const rows = [
      makeRow(dict.rowKiRaw, '1975', formatEuro(state.kiCents, 0)),
      makeRow(dict.rowKiIdx, `× ${coeffStr}`, formatEuro(res.indexedKiCents, 0)),
      makeRow(dict.rowBaseTax, formatPctBps(res.baseBps), formatEuro(res.regionalBaseCents)),
      makeRow(dict.rowProvTax, `${formatOp(state.provOp100)} op.`, formatEuro(res.provincialCents)),
      makeRow(dict.rowGemTax, `${formatOp(state.gemOp100)} op.`, formatEuro(res.municipalCents)),
      makeRow(dict.rowGross, '', formatEuro(res.grossTaxCents), 'is-subtotal')
    ];
    if (res.energyReductionCents > 0) {
      rows.push(makeRow(dict.rowRedEnergy, `−${state.energyPct}%`, '−' + formatEuro(res.energyReductionCents), 'is-reduction'));
    }
    if (res.modestReductionCents > 0) {
      rows.push(makeRow(dict.rowRedModest, 'KI ≤ €745', '−' + formatEuro(res.modestReductionCents), 'is-reduction'));
    }
    if (res.childReductionCents > 0) {
      rows.push(makeRow(dict.rowRedChild, String(state.childrenCount), '−' + formatEuro(res.childReductionCents), 'is-reduction'));
    }
    if (res.disabilityReductionCents > 0) {
      rows.push(makeRow(dict.rowRedDisability, '1', '−' + formatEuro(res.disabilityReductionCents), 'is-reduction'));
    }
    if (res.beHomeReductionCents > 0) {
      rows.push(makeRow(dict.rowRedBeHome, String(state.taxYear), '−' + formatEuro(res.beHomeReductionCents), 'is-reduction'));
    }
    rows.push(makeRow(dict.rowNet, formatPctBps(res.effectiveIndexedBps), formatEuro(res.netTaxCents), 'is-total'));
    el('billTbody').replaceChildren(...rows);

    // 3-Region benchmark rows
    const benches = compareBenchmarkRegions(state);
    const bRows = benches.map(b => {
      const tr = document.createElement('tr');
      if (b.options.region === state.region) tr.className = 'is-active-reg';
      const preset = findPreset(b.options.cityId);
      const td1 = document.createElement('td');
      td1.textContent = regionLabel(b.options.region, dict);
      const td2 = document.createElement('td');
      td2.textContent = preset ? preset.label.split(' (')[0] : dict.customCityOpt;
      const td3 = document.createElement('td');
      td3.className = 'num';
      td3.setAttribute('dir', 'ltr');
      td3.textContent = formatEuro(b.grossTaxCents);
      const td4 = document.createElement('td');
      td4.className = 'num';
      td4.setAttribute('dir', 'ltr');
      td4.textContent = formatEuro(b.netTaxCents);
      tr.append(td1, td2, td3, td4);
      return tr;
    });
    el('benchTbody').replaceChildren(...bRows);
  }

  syncInputs();
  translate();
})();
