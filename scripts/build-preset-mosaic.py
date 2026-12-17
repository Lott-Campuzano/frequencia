#!/usr/bin/env python3
"""Ensambla el mosaico HD 4x5 de los 20 presets obligatorios de Nostalgia UI
y optimiza la compresión PNG de todas las capturas en docs/assets/v3.0 y v3.1.
"""
import json
import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(os.getcwd())
GRID_DIR = Path(os.environ.get("GRID_TMP_DIR", "/tmp/nostalgia-20"))
OUT_DIR = ROOT / os.environ.get("OUT_DIR", "docs/assets")
MOSAIC_PATH = OUT_DIR / "v3.1" / "v3.1-nostalgia-20-presets-galeria.png"


def load_font(size: int, bold: bool = False):
    candidates = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    )
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def build_mosaic():
    manifest_path = GRID_DIR / "manifest.json"
    if not manifest_path.exists():
        print("No se encontró manifest.json para el mosaico", file=sys.stderr)
        sys.exit(1)

    presets = json.loads(manifest_path.read_text(encoding="utf-8"))
    cols = 4
    rows = 5
    card_w = 560
    thumb_h = 350
    footer_h = 58
    card_h = thumb_h + footer_h
    gap = 20
    pad_x = 36
    header_h = 112
    pad_bottom = 36

    canvas_w = pad_x * 2 + cols * card_w + (cols - 1) * gap
    canvas_h = header_h + rows * card_h + (rows - 1) * gap + pad_bottom

    canvas = Image.new("RGB", (canvas_w, canvas_h), (14, 14, 16))
    draw = ImageDraw.Draw(canvas)

    title_font = load_font(34, bold=True)
    sub_font = load_font(17, bold=False)
    card_title_font = load_font(18, bold=True)
    card_meta_font = load_font(13, bold=False)

    draw.text(
        (pad_x, 26),
        "Nostalgia UI v3.1.0 — Galeria completa de los 20 presets (data-theme)",
        fill=(248, 248, 245),
        font=title_font,
    )
    draw.text(
        (pad_x, 70),
        "La Freqüencia · Capturas reales en Chromium con Google Fonts + contraste WCAG 2.1 AA (>= 4.5:1) · Claro y Oscuro",
        fill=(165, 168, 178),
        font=sub_font,
    )

    for idx, p in enumerate(presets[: cols * rows]):
        r = idx // cols
        c = idx % cols
        x = pad_x + c * (card_w + gap)
        y = header_h + r * (card_h + gap)

        # Marco de tarjeta
        draw.rounded_rectangle(
            [x, y, x + card_w, y + card_h],
            radius=12,
            fill=(24, 25, 29),
            outline=(56, 58, 66),
            width=2,
        )

        img_path = GRID_DIR / f"{p['id']}.png"
        if img_path.exists():
            with Image.open(img_path) as im:
                im_rgb = im.convert("RGB").resize((card_w - 4, thumb_h - 2), Image.Resampling.LANCZOS)
                canvas.paste(im_rgb, (x + 2, y + 2))

        # Pie informativo con # + nombre + data-theme + fuentes
        ty = y + thumb_h + 8
        draw.text(
            (x + 14, ty),
            f"{idx + 1:02d}. {p['label']}",
            fill=(245, 245, 242),
            font=card_title_font,
        )
        mode_tag = "OSCURO" if p["mode"] == "dark" else "CLARO"
        draw.text(
            (x + card_w - 14, ty + 3),
            mode_tag,
            fill=(255, 128, 66) if p["mode"] == "dark" else (122, 198, 255),
            font=card_meta_font,
            anchor="ra",
        )
        draw.text(
            (x + 14, ty + 26),
            f"data-theme=\"{p['id']}\"  ·  {p['fonts']}",
            fill=(162, 166, 176),
            font=card_meta_font,
        )

    MOSAIC_PATH.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(MOSAIC_PATH, format="PNG", optimize=True)
    print(f"[OK] Mosaico 20 presets generado: {MOSAIC_PATH} ({MOSAIC_PATH.stat().st_size // 1024} KB)")


def optimize_pngs():
    for folder in (OUT_DIR / "v3.0", OUT_DIR / "v3.1"):
        if not folder.exists():
            continue
        for png in sorted(folder.glob("*.png")):
            before = png.stat().st_size
            with Image.open(png) as im:
                # Cuantización perceptual lossless/near-lossless en paleta adaptativa de 256 colores solo si es muy grande (>700KB),
                # manteniendo PNG RGB nítido para capturas normales.
                if before > 900_000 and "galeria" not in png.name:
                    im.convert("RGB").save(png, format="PNG", optimize=True, compress_level=9)
                else:
                    im.save(png, format="PNG", optimize=True, compress_level=9)
            after = png.stat().st_size
            print(f"  [OPT] {png.relative_to(ROOT)}: {before // 1024} KB -> {after // 1024} KB")


if __name__ == "__main__":
    build_mosaic()
    optimize_pngs()
