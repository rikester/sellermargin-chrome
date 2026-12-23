"""Generate crisp extension icons (16, 48, 128) and 1280x800 Chrome Web Store screenshot."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "icons"
STORE_DIR = ROOT / "store"


def load_font(size: int, bold: bool = False):
    candidates = (
        [
            "C:/Windows/Fonts/segoeuib.ttf",
            "C:/Windows/Fonts/arialbd.ttf",
        ]
        if bold
        else [
            "C:/Windows/Fonts/segoeui.ttf",
            "C:/Windows/Fonts/arial.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def generate_icon(size: int, out_path: Path):
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Dark navy rounded square
    radius = int(s * 0.22)
    draw.rounded_rectangle(
        [(0, 0), (s - 1, s - 1)],
        radius=radius,
        fill="#0f172a",
        outline="#10b981",
        width=max(2, int(s * 0.055)),
    )

    # Three ascending emerald profit bars
    bar_w = int(s * 0.14)
    gap = int(s * 0.08)
    start_x = int(s * 0.20)
    base_y = int(s * 0.78)
    heights = [int(s * 0.22), int(s * 0.38), int(s * 0.54)]
    colors = ["#059669", "#10b981", "#34d399"]

    for i, h in enumerate(heights):
        x0 = start_x + i * (bar_w + gap)
        y0 = base_y - h
        x1 = x0 + bar_w
        y1 = base_y
        draw.rounded_rectangle(
            [(x0, y0), (x1, y1)],
            radius=max(2, int(bar_w * 0.25)),
            fill=colors[i],
        )

    # Small upward spark dot/arrow accent
    dot_r = max(2, int(s * 0.055))
    cx = start_x + 2 * (bar_w + gap) + bar_w // 2
    cy = base_y - heights[2] - int(s * 0.10)
    draw.ellipse([(cx - dot_r, cy - dot_r), (cx + dot_r, cy + dot_r)], fill="#fbbf24")

    final_img = img.resize((size, size), Image.Resampling.LANCZOS)
    final_img.save(out_path, format="PNG")


def generate_screenshot(out_path: Path):
    W, H = 1280, 800
    img = Image.new("RGB", (W, H), "#0b1120")
    draw = ImageDraw.Draw(img)

    f_title = load_font(20, bold=True)
    f_h2 = load_font(16, bold=True)
    f_body = load_font(14, bold=False)
    f_bold = load_font(14, bold=True)
    f_small = load_font(12, bold=False)
    f_small_b = load_font(12, bold=True)
    f_big = load_font(26, bold=True)

    # --- Top Browser Chrome Bar ---
    draw.rectangle([(0, 0), (W, 56)], fill="#1e293b")
    draw.line([(0, 56), (W, 56)], fill="#334155", width=1)

    # Window traffic dots
    for idx, col in enumerate(["#ef4444", "#f59e0b", "#10b981"]):
        cx = 22 + idx * 20
        draw.ellipse([(cx - 6, 22), (cx + 6, 34)], fill=col)

    # Active tab
    draw.rounded_rectangle([(96, 12), (340, 56)], radius=8, fill="#0f172a")
    draw.text((114, 24), "Vintage Sneakers — Listing", fill="#e2e8f0", font=f_small_b)

    # Address bar
    draw.rounded_rectangle([(360, 13), (1150, 43)], radius=15, fill="#0b1220", outline="#334155")
    draw.text((380, 20), "https://marketplace.example.com/listing/nike-dunk-low-retro", fill="#94a3b8", font=f_small)

    # Toolbar icon for SellerMargin (active)
    draw.rounded_rectangle([(1170, 14), (1202, 42)], radius=6, fill="#10b981")
    draw.text((1180, 19), "$", fill="#042f2e", font=f_bold)
    draw.ellipse([(1220, 16), (1248, 44)], fill="#334155")

    # --- Left Pane: Realistic Marketplace Listing Page (0..836) ---
    draw.rectangle([(0, 57), (836, H)], fill="#f8fafc")
    # Header bar inside webpage
    draw.rectangle([(0, 57), (836, 112)], fill="#ffffff")
    draw.line([(0, 112), (836, 112)], fill="#e2e8f0", width=1)
    draw.text((36, 74), "RESELLER MARKETPLACE", fill="#0f172a", font=f_h2)
    draw.rounded_rectangle([(680, 70), (800, 100)], radius=6, fill="#0f172a")
    draw.text((705, 77), "List Item", fill="#ffffff", font=f_small_b)

    # Product card
    draw.rounded_rectangle([(36, 140), (800, 510)], radius=14, fill="#ffffff", outline="#e2e8f0", width=2)
    # Product photo placeholder
    draw.rounded_rectangle([(56, 160), (376, 480)], radius=10, fill="#e2e8f0")
    draw.rounded_rectangle([(116, 250), (316, 390)], radius=16, fill="#0f172a")
    draw.text((146, 308), "SNEAKER PHOTO", fill="#94a3b8", font=f_bold)

    # Product details
    draw.rounded_rectangle([(406, 165), (520, 190)], radius=12, fill="#d1fae5")
    draw.text((418, 170), "ACTIVE COMP", fill="#065f46", font=f_small_b)
    draw.text((406, 205), "Nike Dunk Low Retro (Sz 10)", fill="#0f172a", font=f_title)
    draw.text((406, 240), "$45.00", fill="#10b981", font=f_big)
    draw.text((510, 250), "+ Buyer pays $5.50 shipping", fill="#64748b", font=f_small)

    details = [
        ("Condition:", "Pre-owned — Very Good"),
        ("Sourcing Cost:", "$12.00 (Thrift / Estate)"),
        ("Est. Sell-Through:", "High (14 sold this week)"),
        ("Category:", "Athletic Shoes / Streetwear"),
    ]
    y_det = 295
    for k, v in details:
        draw.text((406, y_det), k, fill="#64748b", font=f_small_b)
        draw.text((530, y_det), v, fill="#1e293b", font=f_small)
        y_det += 28

    draw.rounded_rectangle([(406, 425), (770, 470)], radius=8, fill="#0f172a")
    draw.text((485, 439), "Compare Net Profit in Side Panel ->", fill="#10b981", font=f_bold)

    # Bottom callout strip on webpage
    draw.rounded_rectangle([(36, 535), (800, 750)], radius=14, fill="#0f172a")
    draw.text((64, 565), "Why top resellers use SellerMargin", fill="#10b981", font=f_h2)
    bullets = [
        "• Instant net profit & ROI across 6 marketplaces side-by-side",
        "• Exact fee math: Etsy Offsite Ads (15%), Poshmark $15 tier, Depop Boosted",
        "• Reverse Target-Profit mode: find the exact listing price to hit your goal",
        "• Local SKU Sourcing Log with 1-click CSV export for tax & inventory",
    ]
    by = 605
    for b in bullets:
        draw.text((64, by), b, fill="#e2e8f0", font=f_body)
        by += 32

    # --- Right Pane: SellerMargin Side Panel (836..1280) ---
    sx = 836
    draw.rectangle([(sx, 57), (W, H)], fill="#0f172a")
    draw.line([(sx, 57), (sx, H)], fill="#334155", width=2)

    px = sx + 16
    pw = W - sx - 32  # 412px

    # Panel Header
    draw.rounded_rectangle([(px, 72), (px + 28, 100)], radius=6, fill="#10b981")
    draw.text((px + 8, 76), "$", fill="#042f2e", font=f_h2)
    draw.text((px + 38, 70), "SellerMargin", fill="#f8fafc", font=f_h2)
    draw.text((px + 38, 90), "6-Marketplace Profit & Pricing", fill="#94a3b8", font=f_small)
    draw.rounded_rectangle([(px + pw - 68, 74), (px + pw, 98)], radius=12, fill="#064e3b", outline="#10b981")
    draw.text((px + pw - 56, 79), "Pro $19", fill="#34d399", font=f_small_b)

    # Mode Switch
    draw.rounded_rectangle([(px, 114), (px + pw, 148)], radius=8, fill="#0b1220", outline="#334155")
    draw.rounded_rectangle([(px + 4, 118), (px + pw // 2 - 2, 144)], radius=6, fill="#10b981")
    draw.text((px + 54, 123), "Profit Check", fill="#042f2e", font=f_small_b)
    draw.text((px + pw // 2 + 24, 123), "Target Profit (Reverse)", fill="#94a3b8", font=f_small_b)

    # Inputs Card
    draw.rounded_rectangle([(px, 158), (px + pw, 294)], radius=10, fill="#1e293b", outline="#334155")
    draw.text((px + 12, 168), "Sale Price ($)", fill="#94a3b8", font=f_small_b)
    draw.rounded_rectangle([(px + 12, 186), (px + pw - 12, 214)], radius=6, fill="#0b1220", outline="#10b981")
    draw.text((px + 22, 192), "$ 45.00", fill="#f8fafc", font=f_bold)

    half = (pw - 32) // 2
    draw.text((px + 12, 222), "Item Cost (COGS)", fill="#94a3b8", font=f_small_b)
    draw.rounded_rectangle([(px + 12, 240), (px + 12 + half, 266)], radius=6, fill="#0b1220", outline="#334155")
    draw.text((px + 22, 245), "$ 12.00", fill="#f8fafc", font=f_bold)

    draw.text((px + 20 + half, 222), "Shipping Paid", fill="#94a3b8", font=f_small_b)
    draw.rounded_rectangle([(px + 20 + half, 240), (px + pw - 12, 266)], radius=6, fill="#0b1220", outline="#334155")
    draw.text((px + 30 + half, 245), "$ 5.50", fill="#f8fafc", font=f_bold)

    draw.text((px + 12, 273), "[ ] Etsy Offsite Ads (+15%)     [ ] Depop Boosted (+10%)", fill="#cbd5e1", font=f_small)

    # Results Table Card
    draw.rounded_rectangle([(px, 304), (px + pw, 542)], radius=10, fill="#1e293b", outline="#334155")
    draw.text((px + 12, 314), "Marketplace Comparison", fill="#f8fafc", font=f_bold)
    draw.rounded_rectangle([(px + pw - 135, 312), (px + pw - 12, 332)], radius=10, fill="#064e3b", outline="#10b981")
    draw.text((px + pw - 126, 315), "#1 Shopify: $25.90", fill="#34d399", font=f_small_b)

    # Table headers
    draw.text((px + 12, 342), "PLATFORM", fill="#64748b", font=f_small_b)
    draw.text((px + 170, 342), "NET PROFIT", fill="#64748b", font=f_small_b)
    draw.text((px + 268, 342), "FEES", fill="#64748b", font=f_small_b)
    draw.text((px + 338, 342), "MARGIN", fill="#64748b", font=f_small_b)
    draw.line([(px + 12, 360), (px + pw - 12, 360)], fill="#334155", width=1)

    rows = [
        ("Shopify", "$25.90", "$1.60", "57.6%", True),
        ("Depop", "$25.57", "$1.93", "56.8%", False),
        ("Etsy", "$22.78", "$4.72", "50.6%", False),
        ("Mercari", "$21.20", "$6.30", "47.1%", False),
        ("eBay", "$20.98", "$6.52", "46.6%", False),
        ("Poshmark", "$18.50", "$9.00", "41.1%", False),
    ]
    ry = 366
    for name, net, fee, mgn, is_best in rows:
        if is_best:
            draw.rounded_rectangle([(px + 8, ry - 2), (px + pw - 8, ry + 24)], radius=5, fill="#064e3b")
            draw.text((px + 14, ry + 3), f"{name}  #1", fill="#34d399", font=f_small_b)
        else:
            draw.text((px + 14, ry + 3), name, fill="#f8fafc", font=f_small_b)
        draw.text((px + 175, ry + 3), net, fill="#10b981", font=f_small_b)
        draw.text((px + 268, ry + 3), fee, fill="#cbd5e1", font=f_small)
        draw.text((px + 342, ry + 3), mgn, fill="#cbd5e1", font=f_small)
        ry += 28

    # Saved SKU Log Card
    draw.rounded_rectangle([(px, 552), (px + pw, 784)], radius=10, fill="#1e293b", outline="#334155")
    draw.text((px + 12, 562), "Saved SKU Sourcing Log (3 / 5 free)", fill="#f8fafc", font=f_bold)
    draw.rounded_rectangle([(px + pw - 96, 560), (px + pw - 12, 582)], radius=6, fill="#0b1220", outline="#334155")
    draw.text((px + pw - 88, 564), "Export CSV", fill="#fbbf24", font=f_small_b)

    skus = [
        ("Nike Dunk Low Retro", "Shopify · Net $25.90 @ $45.00"),
        ("Vintage Levi's 501 Jeans", "Depop · Net $31.40 @ $52.00"),
        ("Canon AE-1 Camera Body", "eBay · Net $64.20 @ $120.00"),
    ]
    sy = 594
    for sname, smeta in skus:
        draw.rounded_rectangle([(px + 12, sy), (px + pw - 12, sy + 40)], radius=7, fill="#0b1220", outline="#334155")
        draw.text((px + 22, sy + 5), sname, fill="#f8fafc", font=f_small_b)
        draw.text((px + 22, sy + 21), smeta, fill="#94a3b8", font=f_small)
        sy += 46

    # Upgrade CTA footer
    draw.rounded_rectangle([(px + 12, 738), (px + pw - 12, 772)], radius=8, fill="#10b981")
    draw.text((px + 78, 747), "Upgrade to Pro ($19 one-time) — Unlimited SKUs", fill="#042f2e", font=f_small_b)

    img.save(out_path, format="JPEG", quality=95, subsampling=0)


def main():
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    STORE_DIR.mkdir(parents=True, exist_ok=True)

    for size in (16, 48, 128):
        generate_icon(size, ICONS_DIR / f"icon-{size}.png")

    generate_screenshot(STORE_DIR / "screenshot-1280x800.jpg")
    print("Generated icons and store/screenshot-1280x800.jpg successfully.")


if __name__ == "__main__":
    main()
