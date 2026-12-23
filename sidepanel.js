import {
  calculateAllPlatforms,
  calculateAllRequiredPrices,
  round2,
} from './lib/calculator.js';
import { FREE_SKU_LIMIT, STRIPE_PRO_URL } from './lib/config.js';

const STORAGE_KEYS = {
  SKUS: 'sellermargin_skus',
  IS_PRO: 'sellermargin_is_pro',
  LAST_INPUTS: 'sellermargin_last_inputs',
};

const state = {
  mode: 'forward', // 'forward' | 'reverse'
  skus: [],
  isPro: false,
};

const els = {
  upgradeHeaderBtn: document.getElementById('upgradeHeaderBtn'),
  upgradeFooterBtn: document.getElementById('upgradeFooterBtn'),
  modeForwardBtn: document.getElementById('modeForwardBtn'),
  modeReverseBtn: document.getElementById('modeReverseBtn'),
  primaryInputLabel: document.getElementById('primaryInputLabel'),
  primaryInput: document.getElementById('primaryInput'),
  cogsInput: document.getElementById('cogsInput'),
  shippingInput: document.getElementById('shippingInput'),
  etsyOffsiteToggle: document.getElementById('etsyOffsiteToggle'),
  depopBoostedToggle: document.getElementById('depopBoostedToggle'),
  resultsTitle: document.getElementById('resultsTitle'),
  bestSummaryBadge: document.getElementById('bestSummaryBadge'),
  colMetricHeader: document.getElementById('colMetricHeader'),
  resultsBody: document.getElementById('resultsBody'),
  skuLimitText: document.getElementById('skuLimitText'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  skuNameInput: document.getElementById('skuNameInput'),
  saveSkuBtn: document.getElementById('saveSkuBtn'),
  skuNotice: document.getElementById('skuNotice'),
  skuList: document.getElementById('skuList'),
  skuEmpty: document.getElementById('skuEmpty'),
};

function formatCurrency(value) {
  const num = round2(value);
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toFixed(2)}`;
}

function getInputs() {
  const primary = Math.max(0, Number(els.primaryInput.value) || 0);
  const cogs = Math.max(0, Number(els.cogsInput.value) || 0);
  const shippingCost = Math.max(0, Number(els.shippingInput.value) || 0);
  const etsyOffsiteAds = els.etsyOffsiteToggle.checked;
  const depopBoosted = els.depopBoostedToggle.checked;

  return {
    primary,
    cogs,
    shippingCost,
    etsyOffsiteAds,
    depopBoosted,
  };
}

function renderResults() {
  const { primary, cogs, shippingCost, etsyOffsiteAds, depopBoosted } = getInputs();
  els.resultsBody.replaceChildren();

  let rows;
  if (state.mode === 'forward') {
    els.resultsTitle.textContent = 'Marketplace Comparison';
    els.colMetricHeader.textContent = 'Net Profit';
    rows = calculateAllPlatforms({
      salePrice: primary,
      cogs,
      shippingCost,
      etsyOffsiteAds,
      depopBoosted,
    });
  } else {
    els.resultsTitle.textContent = 'Required Listing Price';
    els.colMetricHeader.textContent = 'List Price';
    rows = calculateAllRequiredPrices({
      targetNetProfit: primary,
      cogs,
      shippingCost,
      etsyOffsiteAds,
      depopBoosted,
    });
  }

  const best = rows[0];
  if (best) {
    els.bestSummaryBadge.textContent =
      state.mode === 'forward'
        ? `#1 ${best.platform}: ${formatCurrency(best.netProfit)}`
        : `#1 ${best.platform}: ${formatCurrency(best.requiredPrice)}`;
  }

  rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    if (idx === 0) {
      tr.classList.add('best-row');
    }

    const tdPlatform = document.createElement('td');
    const platformWrap = document.createElement('div');
    platformWrap.className = 'platform-cell';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = row.platform;
    platformWrap.appendChild(nameSpan);
    if (idx === 0) {
      const rankTag = document.createElement('span');
      rankTag.className = 'rank-tag';
      rankTag.textContent = '#1';
      platformWrap.appendChild(rankTag);
    }
    tdPlatform.appendChild(platformWrap);

    const tdMetric = document.createElement('td');
    tdMetric.className = 'num';
    if (state.mode === 'forward') {
      tdMetric.classList.add(row.netProfit >= 0 ? 'profit-pos' : 'profit-neg');
      tdMetric.textContent = formatCurrency(row.netProfit);
    } else {
      tdMetric.classList.add('profit-pos');
      tdMetric.textContent = formatCurrency(row.requiredPrice);
    }

    const tdFees = document.createElement('td');
    tdFees.className = 'num';
    tdFees.textContent = formatCurrency(row.fees);

    const tdMargin = document.createElement('td');
    tdMargin.className = 'num';
    const marginSpan = document.createElement('span');
    marginSpan.textContent = `${row.marginPct.toFixed(1)}%`;
    const roiSpan = document.createElement('span');
    roiSpan.className = 'sub-metric';
    roiSpan.textContent = `ROI ${row.roiPct.toFixed(0)}%`;
    tdMargin.append(marginSpan, roiSpan);

    tr.append(tdPlatform, tdMetric, tdFees, tdMargin);
    els.resultsBody.appendChild(tr);
  });
}

function showNotice(message) {
  if (!message) {
    els.skuNotice.hidden = true;
    els.skuNotice.textContent = '';
    return;
  }
  els.skuNotice.hidden = false;
  els.skuNotice.textContent = message;
}

function renderSkus() {
  els.skuList.replaceChildren();
  els.skuLimitText.textContent = state.isPro
    ? `${state.skus.length} saved SKUs (Pro Unlimited)`
    : `${state.skus.length} / ${FREE_SKU_LIMIT} free SKUs used`;

  els.skuEmpty.hidden = state.skus.length > 0;

  state.skus.forEach((sku) => {
    const li = document.createElement('li');
    li.className = 'sku-item';

    const main = document.createElement('div');
    main.className = 'sku-item-main';

    const name = document.createElement('div');
    name.className = 'sku-item-name';
    name.textContent = sku.name;

    const meta = document.createElement('div');
    meta.className = 'sku-item-meta';
    meta.textContent = `${sku.bestPlatform} · Net ${formatCurrency(sku.bestProfit)} @ ${formatCurrency(sku.salePrice)}`;

    main.append(name, meta);

    const delBtn = document.createElement('button');
    delBtn.className = 'sku-delete-btn';
    delBtn.type = 'button';
    delBtn.title = 'Remove SKU';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', () => deleteSku(sku.id));

    li.append(main, delBtn);
    els.skuList.appendChild(li);
  });
}

async function saveInputs() {
  if (!chrome?.storage?.local) return;
  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_INPUTS]: {
        mode: state.mode,
        ...getInputs(),
      },
    });
  } catch (err) {
    console.error('Failed to save inputs:', err);
  }
}

async function persistSkus() {
  if (!chrome?.storage?.local) return;
  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.SKUS]: state.skus,
    });
  } catch (err) {
    console.error('Failed to persist SKUs:', err);
  }
}

async function handleSaveSku() {
  showNotice('');
  if (!state.isPro && state.skus.length >= FREE_SKU_LIMIT) {
    showNotice(`Free limit (${FREE_SKU_LIMIT} SKUs) reached. Upgrade to Pro ($19) for unlimited SKUs & CSV export.`);
    return;
  }

  const rawName = els.skuNameInput.value.trim();
  const { primary, cogs, shippingCost, etsyOffsiteAds, depopBoosted } = getInputs();
  const forwardRows = calculateAllPlatforms({
    salePrice: state.mode === 'forward' ? primary : calculateAllRequiredPrices({
      targetNetProfit: primary,
      cogs,
      shippingCost,
      etsyOffsiteAds,
      depopBoosted,
    })[0].requiredPrice,
    cogs,
    shippingCost,
    etsyOffsiteAds,
    depopBoosted,
  });

  const best = forwardRows[0];
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: rawName || `SKU #${state.skus.length + 1}`,
    salePrice: best.salePrice,
    cogs: round2(cogs),
    shippingCost: round2(shippingCost),
    bestPlatform: best.platform,
    bestProfit: best.netProfit,
    marginPct: best.marginPct,
    createdAt: new Date().toISOString(),
  };

  state.skus.unshift(entry);
  els.skuNameInput.value = '';
  renderSkus();
  await persistSkus();
}

async function deleteSku(id) {
  state.skus = state.skus.filter((s) => s.id !== id);
  showNotice('');
  renderSkus();
  await persistSkus();
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function handleExportCsv() {
  showNotice('');
  if (!state.isPro) {
    showNotice('1-Click CSV Export is a Pro feature ($19 one-time). Click Upgrade to Pro to unlock.');
    return;
  }
  if (state.skus.length === 0) {
    showNotice('Save at least one SKU before exporting to CSV.');
    return;
  }

  const headers = [
    'SKU Name',
    'Sale Price',
    'COGS',
    'Shipping',
    'Best Marketplace',
    'Best Net Profit',
    'Margin %',
    'Saved At',
  ];
  const lines = [
    headers.join(','),
    ...state.skus.map((s) =>
      [
        escapeCsvCell(s.name),
        s.salePrice.toFixed(2),
        s.cogs.toFixed(2),
        s.shippingCost.toFixed(2),
        escapeCsvCell(s.bestPlatform),
        s.bestProfit.toFixed(2),
        s.marginPct.toFixed(1),
        escapeCsvCell(s.createdAt),
      ].join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sellermargin-skus-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function setMode(mode) {
  state.mode = mode;
  const isForward = mode === 'forward';
  els.modeForwardBtn.classList.toggle('active', isForward);
  els.modeReverseBtn.classList.toggle('active', !isForward);
  els.modeForwardBtn.setAttribute('aria-selected', String(isForward));
  els.modeReverseBtn.setAttribute('aria-selected', String(!isForward));
  els.primaryInputLabel.textContent = isForward ? 'Sale Price ($)' : 'Target Net Profit ($)';
  renderResults();
  saveInputs();
}

async function init() {
  els.upgradeHeaderBtn.href = STRIPE_PRO_URL;
  els.upgradeFooterBtn.href = STRIPE_PRO_URL;

  if (chrome?.storage?.local) {
    try {
      const stored = await chrome.storage.local.get([
        STORAGE_KEYS.SKUS,
        STORAGE_KEYS.IS_PRO,
        STORAGE_KEYS.LAST_INPUTS,
      ]);
      if (Array.isArray(stored[STORAGE_KEYS.SKUS])) {
        state.skus = stored[STORAGE_KEYS.SKUS];
      }
      state.isPro = Boolean(stored[STORAGE_KEYS.IS_PRO]);
      const last = stored[STORAGE_KEYS.LAST_INPUTS];
      if (last && typeof last === 'object') {
        if (last.primary !== undefined) els.primaryInput.value = last.primary;
        if (last.cogs !== undefined) els.cogsInput.value = last.cogs;
        if (last.shippingCost !== undefined) els.shippingInput.value = last.shippingCost;
        els.etsyOffsiteToggle.checked = Boolean(last.etsyOffsiteAds);
        els.depopBoostedToggle.checked = Boolean(last.depopBoosted);
        if (last.mode === 'reverse') {
          state.mode = 'reverse';
        }
      }
    } catch (err) {
      console.error('Failed to load stored state:', err);
    }
  }

  els.modeForwardBtn.addEventListener('click', () => setMode('forward'));
  els.modeReverseBtn.addEventListener('click', () => setMode('reverse'));

  [
    els.primaryInput,
    els.cogsInput,
    els.shippingInput,
    els.etsyOffsiteToggle,
    els.depopBoostedToggle,
  ].forEach((el) => {
    el.addEventListener('input', () => {
      renderResults();
      saveInputs();
    });
    el.addEventListener('change', () => {
      renderResults();
      saveInputs();
    });
  });

  els.saveSkuBtn.addEventListener('click', handleSaveSku);
  els.skuNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSaveSku();
  });
  els.exportCsvBtn.addEventListener('click', handleExportCsv);

  setMode(state.mode);
  renderSkus();
}

init();
