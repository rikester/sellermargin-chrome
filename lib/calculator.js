/**
 * SellerMargin exact marketplace fee & net profit engine.
 * Pure ES module with zero browser/DOM dependencies.
 */

export const MARKETPLACES = [
  { id: 'etsy', name: 'Etsy' },
  { id: 'ebay', name: 'eBay' },
  { id: 'poshmark', name: 'Poshmark' },
  { id: 'mercari', name: 'Mercari' },
  { id: 'depop', name: 'Depop' },
  { id: 'shopify', name: 'Shopify' },
];

export function round2(value) {
  const num = Number(value) || 0;
  const rounded = Math.round((num + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function sanitizeAmount(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Returns { rate, fixed } for linear-fee marketplaces, or null for piecewise (Poshmark).
 */
export function getLinearFeeParams(platformId, options = {}) {
  const { etsyOffsiteAds = false, depopBoosted = false } = options;

  switch (platformId) {
    case 'etsy':
      // 6.5% transaction + 3% + $0.25 payment + $0.20 listing + optional 15% Offsite Ads
      return {
        rate: 0.065 + 0.03 + (etsyOffsiteAds ? 0.15 : 0),
        fixed: 0.25 + 0.20,
      };
    case 'ebay':
      return { rate: 0.136, fixed: 0.40 };
    case 'mercari':
      // 10% selling + 2.9% + $0.50 payment
      return { rate: 0.10 + 0.029, fixed: 0.50 };
    case 'depop':
      // 3.3% + $0.45 + optional 10% boosted listing
      return {
        rate: 0.033 + (depopBoosted ? 0.10 : 0),
        fixed: 0.45,
      };
    case 'shopify':
      return { rate: 0.029, fixed: 0.30 };
    case 'poshmark':
      return null;
    default:
      throw new Error(`Unknown marketplace: ${platformId}`);
  }
}

/**
 * Computes exact marketplace fee in dollars for a given salePrice.
 */
export function calculatePlatformFee(platformId, salePrice, options = {}) {
  const price = sanitizeAmount(salePrice);
  if (price <= 0) {
    return 0;
  }

  if (platformId === 'poshmark') {
    // 20% on sales $15+, or $2.95 flat under $15
    return price < 15 ? 2.95 : round2(price * 0.20);
  }

  const { rate, fixed } = getLinearFeeParams(platformId, options);
  return round2(price * rate + fixed);
}

/**
 * Forward calculation for a single marketplace.
 */
export function calculatePlatformProfit(platformId, inputs = {}) {
  const salePrice = sanitizeAmount(inputs.salePrice);
  const cogs = sanitizeAmount(inputs.cogs);
  const shippingCost = sanitizeAmount(inputs.shippingCost);
  const options = {
    etsyOffsiteAds: Boolean(inputs.etsyOffsiteAds),
    depopBoosted: Boolean(inputs.depopBoosted),
  };

  const meta = MARKETPLACES.find((m) => m.id === platformId);
  if (!meta) {
    throw new Error(`Unknown marketplace: ${platformId}`);
  }

  const fees = calculatePlatformFee(platformId, salePrice, options);
  const totalCost = cogs + shippingCost;
  const netProfit = round2(salePrice - fees - totalCost);
  const marginPct = salePrice > 0 ? round2((netProfit / salePrice) * 100) : 0;
  const roiPct = totalCost > 0 ? round2((netProfit / totalCost) * 100) : 0;

  return {
    id: meta.id,
    platform: meta.name,
    salePrice: round2(salePrice),
    fees,
    netProfit,
    marginPct,
    roiPct,
  };
}

/**
 * Forward calculation across all 6 marketplaces, sorted by highest netProfit.
 */
export function calculateAllPlatforms(inputs = {}) {
  return MARKETPLACES.map((m) => calculatePlatformProfit(m.id, inputs)).sort(
    (a, b) => b.netProfit - a.netProfit || a.fees - b.fees
  );
}

/**
 * Reverse target-profit calculation for a single marketplace.
 * Solves for the required listing price to achieve targetNetProfit after fees, COGS, and shipping.
 */
export function calculateRequiredPrice(platformId, inputs = {}) {
  const targetNetProfit = Number(inputs.targetNetProfit);
  const safeTarget = Number.isFinite(targetNetProfit) ? targetNetProfit : 0;
  const cogs = sanitizeAmount(inputs.cogs);
  const shippingCost = sanitizeAmount(inputs.shippingCost);
  const options = {
    etsyOffsiteAds: Boolean(inputs.etsyOffsiteAds),
    depopBoosted: Boolean(inputs.depopBoosted),
  };

  const meta = MARKETPLACES.find((m) => m.id === platformId);
  if (!meta) {
    throw new Error(`Unknown marketplace: ${platformId}`);
  }

  const neededAfterFees = safeTarget + cogs + shippingCost;
  let requiredPrice = 0;

  if (neededAfterFees > 0) {
    if (platformId === 'poshmark') {
      // Piecewise fee: $2.95 flat if P < 15, else 20% of P if P >= 15.
      // Check flat regime first; if P_flat < 15 it is valid and strictly lower than P_pct.
      const pFlat = neededAfterFees + 2.95;
      if (pFlat < 15) {
        requiredPrice = round2(pFlat);
      } else {
        requiredPrice = round2(neededAfterFees / 0.8);
      }
    } else {
      const { rate, fixed } = getLinearFeeParams(platformId, options);
      requiredPrice = round2((neededAfterFees + fixed) / (1 - rate));
    }
  }

  const forward = calculatePlatformProfit(platformId, {
    salePrice: requiredPrice,
    cogs,
    shippingCost,
    ...options,
  });

  return {
    id: meta.id,
    platform: meta.name,
    requiredPrice,
    fees: forward.fees,
    netProfit: forward.netProfit,
    marginPct: forward.marginPct,
    roiPct: forward.roiPct,
  };
}

/**
 * Reverse target-profit calculation across all 6 marketplaces, sorted by lowest requiredPrice.
 */
export function calculateAllRequiredPrices(inputs = {}) {
  return MARKETPLACES.map((m) => calculateRequiredPrice(m.id, inputs)).sort(
    (a, b) => a.requiredPrice - b.requiredPrice || a.fees - b.fees
  );
}
