"""
问卦 · 梅花易数 App 图标「月洞观梅」（2026-12-07 创始人选定）。

圆形月洞门（与 Wengua Labs 母标志「门」同样的笔宽、同样左上角留口），门中一朵梅花——透过月洞门看梅，
即《梅花易数》开篇「观梅占」。玄墨绿 #202724 底（中心微亮，同原图标）、香槟金 #c6b18b。
母标志「问」（门＋兑）只留给 Wengua Labs 公司与官网，不再作梅花易数产品图标（创始人：主品牌 logo 不能是梅花易数产品的 logo）。

本文件是原仓库 turnupmason/Wengua_Meihua 的 apps/mobile/scripts/build-app-icon.py 的替换稿，在问卦•黄历仓库
brand/meihua/ 里起草、交付；由原仓库会话复制过去运行。与旧脚本的差别：
  - 画月洞观梅，不再画「问」；
  - **不再写 ../../site/public/icon.png**（官网公司图标保持母标志）；
  - 写 iOS 图标与启动图、Android 各图标、public/icon-meihua.png / icon-meihua.svg（网页版里 App 自己用的图标）。
    原 public/icon.png、icon.svg 是官网首页与网页版共用的标签页图标，是否改成梅花，由创始人另定（见 brand/meihua/README.md）。

在原仓库：python apps/mobile/scripts/build-app-icon.py
预览（任何地方）：python3 -I build-app-icon.py --preview <目录>
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

LU = (32, 39, 36)          # #202724 玄墨绿
LU_LIGHT = (40, 49, 45)    # 中心微亮
JIN = (198, 177, 139)      # #c6b18b 香槟金
CLEAR = (0, 0, 0, 0)
SS = 4

# 标志在 60×60 的格子里（与母标志同一套单位：笔宽 6–7）。
R_OUT, RING = 30, 6                 # 月洞门外半径、环宽
GAP = (232, 250)                    # 左上留口（角度，PIL：自 +x 顺时针）
PLUM_C = (0, 2)                     # 梅心相对门心的偏移（略低于正中，视觉居中）
PLUM_RAD, PETAL = 8.5, 6.2          # 五瓣所在半径、瓣半径
HOLE, CORE = 0.5, 0.22              # 花心空圈、花蕊（占 PLUM_RAD 的比例）


def mark(d: ImageDraw.ImageDraw, cx: float, cy: float, diameter: float):
    s = diameter / (2 * R_OUT)
    E = lambda x, y, r, f: d.ellipse((cx + (x - r) * s, cy + (y - r) * s, cx + (x + r) * s, cy + (y + r) * s), fill=f)
    E(0, 0, R_OUT, JIN + (255,))
    E(0, 0, R_OUT - RING, CLEAR)
    r = R_OUT + 1
    d.pieslice((cx - r * s, cy - r * s, cx + r * s, cy + r * s), GAP[0], GAP[1], fill=CLEAR)
    px, py = PLUM_C
    for i in range(5):
        a = math.radians(-90 + 72 * i)
        E(px + PLUM_RAD * math.cos(a), py + PLUM_RAD * math.sin(a), PETAL, JIN + (255,))
    E(px, py, PLUM_RAD * HOLE, CLEAR)
    E(px, py, PLUM_RAD * CORE, JIN + (255,))


def ground(size: int) -> Image.Image:
    img = Image.new('RGB', (size, size), LU)
    glow = Image.radial_gradient('L').resize((size, size))
    return Image.composite(img, Image.new('RGB', (size, size), LU_LIGHT), glow)


def layer(size: int, share: float) -> Image.Image:
    big = size * SS
    out = Image.new('RGBA', (big, big), CLEAR)
    mark(ImageDraw.Draw(out), big / 2, big / 2, big * share)
    return out


def picture(size: int, share: float) -> Image.Image:
    big = size * SS
    return Image.alpha_composite(ground(big).convert('RGBA'), layer(size, share)).convert('RGB').resize((size, size), Image.LANCZOS)


def masked(img: Image.Image, shape: str) -> Image.Image:
    size = img.size[0]
    big = size * SS
    m = Image.new('L', (big, big), 0)
    dd = ImageDraw.Draw(m)
    if shape == 'circle':
        dd.ellipse((0, 0, big - 1, big - 1), fill=255)
    else:
        dd.rounded_rectangle((0, 0, big - 1, big - 1), radius=big * 0.18, fill=255)
    out = img.convert('RGBA')
    out.putalpha(m.resize((size, size), Image.LANCZOS))
    return out


def svg(size: int = 64, share: float = 0.6, bg: bool = True, fill: str = '#c6b18b') -> str:
    """矢量：环用描边弧（留口），花心用遮罩挖空。"""
    c, s = size / 2, size * share / (2 * R_OUT)
    rm = (R_OUT - RING / 2) * s
    a0, a1 = math.radians(GAP[1]), math.radians(GAP[0] + 360)
    p0 = (c + rm * math.cos(a0), c + rm * math.sin(a0))
    p1 = (c + rm * math.cos(a1), c + rm * math.sin(a1))
    px, py = c + PLUM_C[0] * s, c + PLUM_C[1] * s
    petals = ''.join(f'<circle cx="{px + PLUM_RAD * s * math.cos(math.radians(-90 + 72 * i)):.2f}" cy="{py + PLUM_RAD * s * math.sin(math.radians(-90 + 72 * i)):.2f}" r="{PETAL * s:.2f}"/>' for i in range(5))
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">']
    if bg:
        parts.append(f'<rect width="{size}" height="{size}" rx="{size * 0.22:.1f}" fill="#202724"/>')
    parts.append(f'<defs><mask id="h"><rect width="{size}" height="{size}" fill="#fff"/><circle cx="{px:.2f}" cy="{py:.2f}" r="{PLUM_RAD * HOLE * s:.2f}" fill="#000"/></mask></defs>')
    parts.append(f'<path d="M{p0[0]:.2f} {p0[1]:.2f} A{rm:.2f} {rm:.2f} 0 1 1 {p1[0]:.2f} {p1[1]:.2f}" fill="none" stroke="{fill}" stroke-width="{RING * s:.2f}"/>')
    parts.append(f'<g fill="{fill}"><g mask="url(#h)">{petals}</g><circle cx="{px:.2f}" cy="{py:.2f}" r="{PLUM_RAD * CORE * s:.2f}"/></g></svg>\n')
    return ''.join(parts)


def preview(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    picture(1024, 0.58).save(out / 'meihua-app-icon-1024.png', optimize=True)
    for px in (512, 180, 120, 60, 32, 16):
        picture(px, 0.58 if px > 32 else 0.7).save(out / f'meihua-app-icon-{px}.png', optimize=True)
    layer(1024, 0.98).resize((1024, 1024), Image.LANCZOS).save(out / 'meihua-mark-gold-1024.png', optimize=True)
    (out / 'meihua-app-icon.svg').write_text(svg(), encoding='utf-8')
    (out / 'meihua-mark-gold.svg').write_text(svg(bg=False, share=0.98), encoding='utf-8')
    (out / 'meihua-mark-ink.svg').write_text(svg(bg=False, share=0.98, fill='#202724'), encoding='utf-8')
    print('preview written to', out)


def main():
    root = Path(__file__).resolve().parents[1]  # apps/mobile
    icon = picture(1024, 0.58)
    icon.save(root / 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
    icon.resize((512, 512), Image.LANCZOS).save(root / 'public/icon-meihua.png', optimize=True)
    (root / 'public/icon-meihua.svg').write_text(svg(), encoding='utf-8')
    launch = picture(2732, 0.12)
    for name in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        launch.save(root / 'ios/App/App/Assets.xcassets/Splash.imageset' / name, optimize=True)
    res = root / 'android/app/src/main/res'
    for folder, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        base = picture(px * 2, 0.58).resize((px, px), Image.LANCZOS)
        masked(base, 'square').save(res / f'mipmap-{folder}/ic_launcher.png', optimize=True)
        masked(base, 'circle').save(res / f'mipmap-{folder}/ic_launcher_round.png', optimize=True)
        fg = px * 108 // 48
        layer(fg, 0.40).resize((fg, fg), Image.LANCZOS).save(res / f'mipmap-{folder}/ic_launcher_foreground.png', optimize=True)
    (res / 'values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#202724</color>\n</resources>\n', encoding='utf-8')
    print('梅花易数 icon, launch images, Android icons and public/icon-meihua.* written; site/public/icon.png untouched')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--preview':
        preview(Path(sys.argv[2]))
    else:
        main()
