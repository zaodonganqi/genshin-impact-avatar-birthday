"""Draw the page's logotype as SVG and write it into index.html.

The six characters of 提瓦特生日历 are taken from the outlines of Noto Sans SC
Black (SIL Open Font License), read from the font installed on this machine, so
the logo is plain vector paths: it renders without any font and can be recolored
or reshaped by hand. Everything around them — the cake badge, the sticker
outline and the colored extrusion, the sparkles — is drawn here from basic
shapes.

Run ``pnpm logo`` (or ``python -I -B -X utf8 scripts/build_logo.py``) after
changing anything below. It rewrites ``src/assets/logo.svg`` (the whole
logotype, imported by the TopBar component) and ``public/favicon.svg`` (the
cake badge alone).
"""

from __future__ import annotations

import argparse
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

PROJECT_DIR = Path(__file__).resolve().parents[1]
LOGO = PROJECT_DIR / "src/assets/logo.svg"
FAVICON = PROJECT_DIR / "public/favicon.svg"
DEFAULT_FONT = Path(r"C:\Windows\Fonts\NotoSansSC-VF.ttf")
TEXT = "提瓦特生日历"
SIZE = 96          # 字号，与 SVG 用户单位相同
TRACKING = 0.03    # 字距（em）
WEIGHT = 900       # Noto Sans SC Black
# 每个字上下错位（单位）和旋转（度），让标题像手排的一样有起伏
LIFT = [0, -7, 3, -5, 5, -2]
TILT = [-2.5, 2.5, -1.5, 2, -2, 1.5]
# “生日”两个字用薄荷绿，其余用白到淡紫
FILL = ["logo-word", "logo-word", "logo-word", "logo-birthday", "logo-birthday", "logo-word"]
INK = "#14174a"     # 贴纸描边
EXTRUDE = "#4351e8"  # 字底下的厚度
BADGE = (86, 100, 60)  # 蛋糕徽章的圆心 x、y 与半径
OUTLINE = 8        # 贴纸描边向外扩的宽度（笔画宽度的一半）
# 徽章左右两侧的留白：画布左缘到徽章、徽章到第一个字、最后一个字到画布右缘，三处相等
GAP = 40
MARGIN = 22        # viewBox 上下留白，放描边、厚度和星光


def outlines(font_path: Path) -> list[dict]:
    """Each character's outline as SVG path data, with the baseline at y = 0."""
    font = TTFont(str(font_path))
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": WEIGHT})
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    scale = SIZE / font["head"].unitsPerEm
    result = []
    for char in TEXT:
        name = cmap[ord(char)]
        bounds = BoundsPen(glyphs)
        glyphs[name].draw(bounds)
        if bounds.bounds is None:
            raise ValueError(f"字体里没有“{char}”的字形")
        pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        # 字体坐标 y 向上、SVG 向下：翻过来并缩放到字号
        glyphs[name].draw(TransformPen(pen, Transform(scale, 0, 0, -scale, 0, 0)))
        x0, y0, x1, y1 = (v * scale for v in bounds.bounds)
        result.append(
            {
                "d": pen.getCommands(),
                "advance": glyphs[name].width * scale,
                "center": ((x0 + x1) / 2, -(y0 + y1) / 2),
                "left": x0,
                "right": x1,
                "top": -y1,
                "bottom": -y0,
            }
        )
    return result


def sparkle(cx: float, cy: float, size: float, fill: str, cls: str = "") -> str:
    """A four-point sparkle: four curves meeting at the center."""

    def f(v: float) -> str:
        return f"{v:.1f}".rstrip("0").rstrip(".")

    return (
        f'<path class="spark {cls}" d="M{f(cx)} {f(cy - size)}'
        f'Q{f(cx)} {f(cy)} {f(cx + size)} {f(cy)}'
        f'Q{f(cx)} {f(cy)} {f(cx)} {f(cy + size)}'
        f'Q{f(cx)} {f(cy)} {f(cx - size)} {f(cy)}'
        f'Q{f(cx)} {f(cy)} {f(cx)} {f(cy - size)}Z" fill="{fill}"/>'
    )


def badge() -> str:
    """The cake badge, drawn around the circle in BADGE."""
    bx, by, radius = BADGE
    # 蛋糕以 k 为基准：整体比圆心低一些，给火苗留出位置
    k = by + 12
    return f"""<g class="logo-badge">
<circle cx="{bx}" cy="{by}" r="{radius + 4}" fill="{INK}"/>
<circle cx="{bx}" cy="{by}" r="{radius}" fill="url(#logo-badge)"/>
<rect x="{bx - 36}" y="{k + 27}" width="72" height="7" rx="3.5" fill="#ffffff" opacity=".95"/>
<rect x="{bx - 28}" y="{k + 4}" width="56" height="25" rx="7" fill="#fff4e6"/>
<rect x="{bx - 28}" y="{k - 3}" width="56" height="15" rx="7.5" fill="#35ed7e"/>
<circle cx="{bx - 16}" cy="{k + 12}" r="5" fill="#35ed7e"/><circle cx="{bx}" cy="{k + 14}" r="5.5" fill="#35ed7e"/><circle cx="{bx + 16}" cy="{k + 11}" r="5" fill="#35ed7e"/>
<rect x="{bx - 20}" y="{k - 22}" width="40" height="24" rx="6" fill="#ffd9ea"/>
<rect x="{bx - 20}" y="{k - 27}" width="40" height="13" rx="6.5" fill="#ffffff"/>
<circle cx="{bx - 10}" cy="{k - 14}" r="4" fill="#ffffff"/><circle cx="{bx}" cy="{k - 12}" r="4.5" fill="#ffffff"/><circle cx="{bx + 10}" cy="{k - 15}" r="4" fill="#ffffff"/>
<rect x="{bx - 3}" y="{k - 50}" width="6" height="26" rx="3" fill="#eb459e"/>
<rect x="{bx - 3}" y="{k - 45}" width="6" height="3" fill="#ffffff" opacity=".85"/><rect x="{bx - 3}" y="{k - 38}" width="6" height="3" fill="#ffffff" opacity=".85"/>
<circle class="flame-glow" cx="{bx}" cy="{k - 52}" r="10" fill="#ffcf5c" opacity=".28"/>
<path class="flame" d="M{bx} {k - 66}C{bx + 4.5} {k - 59} {bx + 6.5} {k - 56} {bx + 6.5} {k - 52.5}A6.5 6.5 0 0 1 {bx - 6.5} {k - 52.5}C{bx - 6.5} {k - 56} {bx - 4.5} {k - 59} {bx} {k - 66}Z" fill="#ffcf5c"/>
<circle cx="{bx}" cy="{k - 52.5}" r="2.6" fill="#fff8dc"/>
</g>"""


BADGE_GRADIENT = (
    '<linearGradient id="logo-badge" x1="0" y1="0" x2="1" y2="1">'
    '<stop offset="0" stop-color="#7c8cff"/><stop offset="1" stop-color="#9b6bff"/></linearGradient>'
)


def compose(glyphs: list[dict]) -> str:
    step = SIZE * (1 + TRACKING)
    bx, by, radius = BADGE
    # 徽章描边的外缘到第一个字的描边，正好留 GAP
    word_x = bx + radius + OUTLINE + GAP + OUTLINE - glyphs[0]["left"]
    # 整组字的墨迹中心与徽章圆心等高
    baseline = by - sum(g["center"][1] + lift for g, lift in zip(glyphs, LIFT)) / len(glyphs)
    tops = [baseline + lift + g["top"] for g, lift in zip(glyphs, LIFT)]
    bottoms = [baseline + lift + g["bottom"] for g, lift in zip(glyphs, LIFT)]
    top, bottom = min(tops), max(bottoms)
    # 最后一个字的描边外缘
    right = word_x + step * (len(glyphs) - 1) + glyphs[-1]["right"] + OUTLINE

    defs = []
    for index, (glyph, lift, tilt) in enumerate(zip(glyphs, LIFT, TILT)):
        cx, cy = glyph["center"]
        defs.append(
            f'<path id="logo-g{index}" transform="translate({word_x + index * step:.1f} {baseline + lift:.1f})'
            f' rotate({tilt} {cx:.1f} {cy:.1f})" d="{glyph["d"]}"/>'
        )
    uses = "".join(f'<use href="#logo-g{i}"/>' for i in range(len(glyphs)))
    faces = "".join(f'<use href="#logo-g{i}" fill="url(#{fill})"/>' for i, fill in enumerate(FILL))

    # 星光与彩屑：字尾留白里一颗薄荷绿星光，“日”字上方一颗白色小星光，徽章左侧留白里几点彩屑
    decor = "".join(
        [
            sparkle(right + GAP * 0.5, top + 2, 11, "#35ed7e", "spark--mint"),
            sparkle(word_x + step * 3.4 + 6, top - 12, 8, "#ffffff", "spark--white"),
            f'<circle class="spark" cx="{bx - radius - 8}" cy="{by - radius + 14}" r="3.4" fill="#ffffff"/>',
            f'<circle class="spark" cx="{bx + radius + 18}" cy="{by + 40}" r="4" fill="#eb459e"/>',
            f'<circle class="spark" cx="{bx - radius - 2}" cy="{by + radius - 6}" r="3" fill="#35ed7e"/>',
            f'<rect class="spark" x="{bx + radius + 8}" y="{by - radius + 4}" width="10" height="4" rx="2" fill="#ffffff" transform="rotate(-35 {bx + radius + 13} {by - radius + 6})"/>',
        ]
    )

    # 左右各留 GAP，徽章在整幅图里左右居中感才对
    vx, vy = bx - radius - OUTLINE - GAP, min(by - radius - 4, top - 20) - MARGIN
    vw, vh = right + GAP - vx, max(by + radius + 4, bottom + 20) - vy + MARGIN
    return f"""<svg class="logo-svg" xmlns="http://www.w3.org/2000/svg" viewBox="{vx:.0f} {vy:.0f} {vw:.0f} {vh:.0f}" role="img" aria-labelledby="logo-title">
<title id="logo-title">提瓦特生日历</title>
<defs>
<linearGradient id="logo-word" x1="0" y1="{top - 6:.0f}" x2="0" y2="{bottom + 6:.0f}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9cdff"/></linearGradient>
<linearGradient id="logo-birthday" x1="0" y1="{top - 6:.0f}" x2="0" y2="{bottom + 6:.0f}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#dcffe9"/><stop offset="1" stop-color="#35ed7e"/></linearGradient>
{BADGE_GRADIENT}
<filter id="logo-shadow" x="-6%" y="-20%" width="112%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#05061a" flood-opacity=".5"/></filter>
{chr(10).join(defs)}
</defs>
<g filter="url(#logo-shadow)">
<g transform="translate(0 9)" fill="{EXTRUDE}" stroke="{EXTRUDE}" stroke-width="18" stroke-linejoin="round" stroke-linecap="round">{uses}</g>
<g fill="{INK}" stroke="{INK}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round">{uses}</g>
<g stroke-linejoin="round">{faces}</g>
{badge()}
</g>
{decor}
</svg>"""


def favicon() -> str:
    """The cake badge on its own, for the browser tab."""
    bx, by, radius = BADGE
    edge = radius + 6
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{bx - edge} {by - edge} {edge * 2} {edge * 2}">\n'
        f"<defs>{BADGE_GRADIENT}</defs>\n{badge()}\n</svg>\n"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="绘制页面的 SVG 标题和网站图标")
    parser.add_argument("--font", type=Path, default=DEFAULT_FONT, help="Noto Sans SC 字体文件")
    args = parser.parse_args()
    svg = compose(outlines(args.font))
    LOGO.parent.mkdir(parents=True, exist_ok=True)
    LOGO.write_text(svg + "\n", encoding="utf-8", newline="\n")
    FAVICON.write_text(favicon(), encoding="utf-8", newline="\n")
    print(f"标题 SVG {len(svg.encode('utf-8')) / 1024:.1f} KB，已写入 {LOGO.relative_to(PROJECT_DIR)} 和 {FAVICON.relative_to(PROJECT_DIR)}")


if __name__ == "__main__":
    main()
