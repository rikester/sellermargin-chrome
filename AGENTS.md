# SellerMargin Chrome Extension (`e2-sellermargin-chrome`)

## Purpose & Stack
- **Purpose:** Manifest V3 Chrome Side Panel extension for resellers to calculate exact marketplace fees, net profit, margin, ROI, and reverse target-profit listing prices across Etsy, eBay, Poshmark, Mercari, Depop, and Shopify, with a local Saved SKU Sourcing Log and CSV export.
- **Stack:** Vanilla ES Modules (Chrome MV3 Side Panel, `chrome.storage.local`), Node.js built-in test runner (`node --test`), Python Pillow (icons & Chrome Web Store screenshot), PowerShell (`scripts/package.ps1`).

## Key Commands (PowerShell)
- Run unit tests: `node --test`
- Package extension zip: `.\scripts\package.ps1`

## Workspace Layout
- `manifest.json` — MV3 manifest (`sidePanel` and `storage` permissions only)
- `service-worker.js` — Sets `openPanelOnActionClick: true`
- `sidepanel.html`, `sidepanel.css`, `sidepanel.js` — Dark-navy & emerald Side Panel UI
- `lib/config.js` — Stripe Pro URL & free SKU limit constants
- `lib/calculator.js` — Forward profit & reverse target-profit calculation engine
- `test/calculator.test.js` — Unit tests for all 6 marketplaces & edge cases
- `icons/` — `icon-16.png`, `icon-48.png`, `icon-128.png`
- `store/` — `LISTING.md`, `PRIVACY_POLICY.md`, `screenshot-1280x800.jpg`
- `scripts/` — `generate_assets.py`, `package.ps1`
- `dist/` — Packaged `.zip` output

## Guardrails
- Keep `permissions` in `manifest.json` strictly limited to `["sidePanel", "storage"]`.
- Never use `eval()`, `new Function()`, or inline `<script>` in extension pages (MV3 CSP).
- Keep `lib/calculator.js` free of `chrome.*` APIs so it runs identically in browser ES modules and `node --test`.
