"""
问卦•黄历 图标生成（2026-12-07）。只用矩形，与 Wengua Labs 母标志（问 = 门 + 兑）同一套笔画尺寸：
竖笔、横笔宽 7，爻高 6，断爻两段各 12、中间空 6。

主标志「历本坤」：一页历本（外框 + 顶上两个装订环），内为坤卦 ☷（三爻皆断）。
  坤为地，地色黄（《坤·文言》「天玄而地黄」；六五「黄裳元吉」）——历本上写着「黄」，合起来是「黄历」。
备选「门坤」：母标志的「门」，内换坤卦。只作对照，不启用（母标志规定内爻必须是兑，避免被看成改动的母标志）。

用法：python3 -I brand/huangli/build.py   （需要 Pillow）
输出：brand/huangli/svg/*.svg、brand/huangli/png/*.png，并复制网页用图标到 apps/huangli/public/。
"""
from pathlib import Path
import shutil
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
INK = '#202724'    # 玄墨绿（母品牌主底色）
GOLD = '#c6b18b'   # 香槟金
CREAM = '#f3ecdd'  # 米白
INK_LIGHT = '#28312d'  # 底色中心微亮（与问卦、梅花易数图标一致，2026-12-07）

# 坤卦三爻（自上而下），每爻断为两段：x 35–47、53–65。
KUN = [(35, y, 12, 6) for y in (43, 56, 69)] + [(53, y, 12, 6) for y in (43, 56, 69)]

# 主标志：历本。外框 x 20–80、y 26–86；顶边加厚为「书眉」；两个装订环穿出上沿。
LIBEN = [
    (20, 26, 7, 60),   # 左竖
    (73, 26, 7, 60),   # 右竖
    (20, 26, 60, 11),  # 书眉（顶边加厚）
    (20, 79, 60, 7),   # 底边
    (33, 18, 7, 14),   # 左装订环
    (60, 18, 7, 14),   # 右装订环
] + KUN
LIBEN_BOX = (14, 12, 72, 80)  # 标志外接框（含留白前）

# 备选：门坤（母标志的门，开口在上）。
MENKUN = [(20, 18, 7, 66), (20, 18, 13, 7), (39, 18, 41, 7), (73, 18, 7, 66)] + [(35, y + 1, 12, 6) for y in (37, 50, 63)] + [(53, y + 1, 12, 6) for y in (37, 50, 63)]
MENKUN_BOX = (14, 12, 72, 78)


def svg(rects, box, fill, bg=None, size=None, pad=0.0):
    x0, y0, w, h = box
    if bg:  # 方形图标：标志居中，四周留白 pad（占边长比例）
        side = max(w, h) / (1 - 2 * pad)
        cx, cy = x0 + w / 2, y0 + h / 2
        vb = (cx - side / 2, cy - side / 2, side, side)
    else:
        vb = (x0, y0, w, h)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]:g} {vb[1]:g} {vb[2]:g} {vb[3]:g}"' + (f' width="{size}" height="{size}"' if size else '') + '>']
    if bg:
        r = vb[2] * 0.2237  # iOS 圆角近似；App Store 上传的 1024 图另出直角版
        parts.append(f'<defs><radialGradient id="g"><stop offset="0" stop-color="{INK_LIGHT}"/><stop offset="1" stop-color="{bg}"/></radialGradient></defs>')
        parts.append(f'<rect x="{vb[0]:g}" y="{vb[1]:g}" width="{vb[2]:g}" height="{vb[3]:g}" rx="{r:g}" fill="url(#g)"/>')
    parts.append(f'<g fill="{fill}">' + ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}"/>' for x, y, w, h in rects) + '</g></svg>')
    return ''.join(parts) + '\n'


def png(rects, box, fill, bg, px, pad, rounded, out):
    """用 4 倍超采样画矩形，再缩到 px。"""
    s = 4
    big = px * s
    x0, y0, w, h = box
    side = max(w, h) / (1 - 2 * pad)
    ox, oy = x0 + w / 2 - side / 2, y0 + h / 2 - side / 2
    k = big / side
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    if bg:
        # 中心微亮：与原问卦图标（apps/mobile/scripts/build-app-icon.py 的 ground）同法
        glow = Image.radial_gradient('L').resize((big, big))
        ground = Image.composite(Image.new('RGB', (big, big), bg), Image.new('RGB', (big, big), INK_LIGHT), glow).convert('RGBA')
        m = Image.new('L', (big, big), 0)
        md = ImageDraw.Draw(m)
        if rounded:
            md.rounded_rectangle([0, 0, big - 1, big - 1], radius=int(big * 0.2237), fill=255)
        else:
            md.rectangle([0, 0, big, big], fill=255)
        img.paste(ground, (0, 0), m)
    d = ImageDraw.Draw(img)
    for x, y, rw, rh in rects:
        d.rectangle([round((x - ox) * k), round((y - oy) * k), round((x + rw - ox) * k) - 1, round((y + rh - oy) * k) - 1], fill=fill)
    img.resize((px, px), Image.LANCZOS).save(out)


def main():
    sv, pn = HERE / 'svg', HERE / 'png'
    sv.mkdir(exist_ok=True)
    pn.mkdir(exist_ok=True)
    for name, fill in [('gold', GOLD), ('ink', INK), ('cream', CREAM), ('black', '#000000'), ('white', '#ffffff')]:
        (sv / f'huangli-mark-{name}.svg').write_text(svg(LIBEN, LIBEN_BOX, fill))
    (sv / 'huangli-mark-currentcolor.svg').write_text(svg(LIBEN, LIBEN_BOX, 'currentColor'))
    (sv / 'huangli-app-icon.svg').write_text(svg(LIBEN, LIBEN_BOX, GOLD, bg=INK, pad=0.17))
    (sv / 'alt-menkun-app-icon.svg').write_text(svg(MENKUN, MENKUN_BOX, GOLD, bg=INK, pad=0.2))
    # App Store 1024 必须不透明、直角（苹果自己切圆角）；其余尺寸同样直角不透明，系统加圆角。
    for px in (1024, 512, 192, 180, 167, 152, 120, 87, 80, 76, 60, 58, 40, 29, 20):
        png(LIBEN, LIBEN_BOX, GOLD, INK, px, 0.17, False, pn / f'huangli-app-icon-{px}.png')
    # 网页 favicon：小尺寸留白收窄，圆角底。
    for px in (32, 16):
        png(LIBEN, LIBEN_BOX, GOLD, INK, px, 0.1, True, pn / f'huangli-favicon-{px}.png')
    png(LIBEN, LIBEN_BOX, GOLD, None, 1024, 0.0, False, pn / 'huangli-mark-gold-1024.png')
    png(LIBEN, LIBEN_BOX, INK, None, 1024, 0.0, False, pn / 'huangli-mark-ink-1024.png')
    png(MENKUN, MENKUN_BOX, GOLD, INK, 512, 0.2, False, pn / 'alt-menkun-app-icon-512.png')
    # 网页用：public/
    pub = ROOT / 'apps' / 'huangli' / 'public'
    (pub / 'icon.svg').write_text(svg(LIBEN, LIBEN_BOX, GOLD, bg=INK, pad=0.12))
    shutil.copy(pn / 'huangli-app-icon-180.png', pub / 'apple-touch-icon.png')
    shutil.copy(pn / 'huangli-app-icon-192.png', pub / 'icon-192.png')
    shutil.copy(pn / 'huangli-app-icon-512.png', pub / 'icon-512.png')
    shutil.copy(pn / 'huangli-favicon-32.png', pub / 'favicon-32.png')
    # 官网介绍页 /huangli 用（随 site/huangli/img/ 一起复制到原仓库 site/public/huangli/img/）
    img = ROOT / 'site' / 'huangli' / 'img'
    (img / 'icon.svg').write_text(svg(LIBEN, LIBEN_BOX, GOLD, bg=INK, pad=0.12))
    shutil.copy(pn / 'huangli-app-icon-180.png', img / 'apple-touch-icon.png')
    shutil.copy(pn / 'huangli-favicon-32.png', img / 'favicon-32.png')
    print('ok')


if __name__ == '__main__':
    main()
