import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlatformFee,
  calculatePlatformProfit,
  calculateAllPlatforms,
  calculateRequiredPrice,
  calculateAllRequiredPrices,
} from '../lib/calculator.js';
import { STRIPE_PRO_URL, FREE_SKU_LIMIT } from '../lib/config.js';

test('config exports expected constants', () => {
  assert.equal(STRIPE_PRO_URL, 'https://buy.stripe.com/00w9AU2zFbkzggPfdddwc0c');
  assert.equal(FREE_SKU_LIMIT, 5);
});

test('forward fee & profit: Etsy standard vs Offsite Ads 15%', () => {
  // Standard Etsy on $100: 6.5% ($6.50) + 3% ($3.00) + $0.25 + $0.20 = $9.95
  const std = calculatePlatformProfit('etsy', {
    salePrice: 100,
    cogs: 30,
    shippingCost: 5,
    etsyOffsiteAds: false,
  });
  assert.equal(std.fees, 9.95);
  assert.equal(std.netProfit, 55.05);
  assert.equal(std.marginPct, 55.05);

  // Offsite Ads (+15% = $15.00): total fees = $24.95
  const ads = calculatePlatformProfit('etsy', {
    salePrice: 100,
    cogs: 30,
    shippingCost: 5,
    etsyOffsiteAds: true,
  });
  assert.equal(ads.fees, 24.95);
  assert.equal(ads.netProfit, 40.05);
});

test('forward fee & profit: eBay, Mercari, Depop (standard & boosted), Shopify', () => {
  // eBay: 13.6% + $0.40 on $50 = $6.80 + $0.40 = $7.20
  const ebay = calculatePlatformProfit('ebay', { salePrice: 50, cogs: 15, shippingCost: 5 });
  assert.equal(ebay.fees, 7.2);
  assert.equal(ebay.netProfit, 22.8);

  // Mercari: 10% + 2.9% + $0.50 on $50 = $6.45 + $0.50 = $6.95
  const mercari = calculatePlatformProfit('mercari', { salePrice: 50, cogs: 15, shippingCost: 5 });
  assert.equal(mercari.fees, 6.95);
  assert.equal(mercari.netProfit, 23.05);

  // Depop standard: 3.3% + $0.45 on $50 = $1.65 + $0.45 = $2.10
  const depopStd = calculatePlatformProfit('depop', { salePrice: 50, cogs: 15, shippingCost: 5, depopBoosted: false });
  assert.equal(depopStd.fees, 2.1);
  assert.equal(depopStd.netProfit, 27.9);

  // Depop boosted: +10% ($5.00) -> $7.10
  const depopBoost = calculatePlatformProfit('depop', { salePrice: 50, cogs: 15, shippingCost: 5, depopBoosted: true });
  assert.equal(depopBoost.fees, 7.1);
  assert.equal(depopBoost.netProfit, 22.9);

  // Shopify: 2.9% + $0.30 on $50 = $1.45 + $0.30 = $1.75
  const shopify = calculatePlatformProfit('shopify', { salePrice: 50, cogs: 15, shippingCost: 5 });
  assert.equal(shopify.fees, 1.75);
  assert.equal(shopify.netProfit, 28.25);
});

test('forward fee: Poshmark < $15 vs >= $15 threshold', () => {
  assert.equal(calculatePlatformFee('poshmark', 10), 2.95);
  assert.equal(calculatePlatformFee('poshmark', 14.99), 2.95);
  assert.equal(calculatePlatformFee('poshmark', 15), 3.0);
  assert.equal(calculatePlatformFee('poshmark', 40), 8.0);
});

test('calculateAllPlatforms returns all 6 sorted by highest netProfit', () => {
  const rows = calculateAllPlatforms({
    salePrice: 45,
    cogs: 12,
    shippingCost: 5.5,
  });
  assert.equal(rows.length, 6);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i - 1].netProfit >= rows[i].netProfit);
  }
  assert.equal(rows[0].id, 'shopify');
});

test('reverse target-profit math: linear marketplaces round-trip', () => {
  const platforms = ['etsy', 'ebay', 'mercari', 'depop', 'shopify'];
  for (const id of platforms) {
    const rev = calculateRequiredPrice(id, {
      targetNetProfit: 20,
      cogs: 10,
      shippingCost: 4,
      etsyOffsiteAds: id === 'etsy',
      depopBoosted: id === 'depop',
    });
    // Verify netProfit at requiredPrice is within $0.01 of targetNetProfit
    assert.ok(
      Math.abs(rev.netProfit - 20) <= 0.01,
      `${id} netProfit ${rev.netProfit} should match target 20`
    );
  }
});

test('reverse target-profit math: Poshmark $15 threshold edge cases', () => {
  // Region 1: neededAfterFees < 12.00 -> flat $2.95 applies
  const under = calculateRequiredPrice('poshmark', {
    targetNetProfit: 5,
    cogs: 2,
    shippingCost: 0,
  });
  assert.equal(under.requiredPrice, 9.95);
  assert.equal(under.fees, 2.95);
  assert.equal(under.netProfit, 5);

  // Region 2: overlap zone (12.00 <= neededAfterFees < 12.05) -> lower flat price < $15 wins
  const overlap = calculateRequiredPrice('poshmark', {
    targetNetProfit: 10.02,
    cogs: 2,
    shippingCost: 0,
  });
  assert.equal(overlap.requiredPrice, 14.97);
  assert.equal(overlap.fees, 2.95);
  assert.equal(overlap.netProfit, 10.02);

  // Region 3: neededAfterFees >= 12.05 -> 20% fee applies
  const above = calculateRequiredPrice('poshmark', {
    targetNetProfit: 10,
    cogs: 5,
    shippingCost: 0,
  });
  assert.equal(above.requiredPrice, 18.75);
  assert.equal(above.fees, 3.75);
  assert.equal(above.netProfit, 10);
});

test('calculateAllRequiredPrices returns all 6 sorted by lowest requiredPrice', () => {
  const rows = calculateAllRequiredPrices({
    targetNetProfit: 25,
    cogs: 12,
    shippingCost: 5,
  });
  assert.equal(rows.length, 6);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i - 1].requiredPrice <= rows[i].requiredPrice);
  }
  assert.equal(rows[0].id, 'shopify');
});
