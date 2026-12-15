"""阐微扫描本与电子本单字异文（vdiff 的 sub 且两路 OCR 都不同于电子本＝「E错」票）：先按已抽看定为 OCR 误认的字对剔除，其余每条裁下字形拼成格子图供看图定结论。
用法：python3 -X utf8 -P -E vsubs.py <草稿目录S> <输出前缀> [pending]   → <前缀>_NN.png 与 <前缀>.json（每格编号对应）
  加 pending：改出「待看」票（旧 OCR 无对应或读成第三个字），先剔除异体字对与 OCR 误认字对，每张 80 格。
"""
import sys, json
from PIL import Image, ImageDraw, ImageFont
S, out = sys.argv[1], sys.argv[2]
FONT = ImageFont.truetype('/System/Library/Fonts/STHeiti Medium.ttc', 17)
# 抽看过的 OCR 误认字对（电子本字, OCR 字）：扫描本实为电子本字
OCR_CONFUSE = set(map(tuple, ['又叉', '元兀', '干千', '曰日', '半牛', '土十', '八入', '运连', '夭天', '干于', '财则',
                              '不水', '耗髦', '而面', '而百', '介蚧', '伤务', '伤秎', '致臻', '仲促', '其共', '枯柘', '本木']))
# 扫描本用的异体字（电子本字, 扫描本字）：不算讹
YITI = set(map(tuple, '劫刦 即卽 回囘 疏疎 卫衞 确碻 暖煖 创剏 熔镕 只祇 气炁 宁甯 沉沈 复覆 余馀 与與 刃刄 并幷'.split()))
OCR_MORE = set(map(tuple, ('戌成 三一 二一 卯卵 壬王 土士 又义 酉西 尚倘 即郎 运莲 壬玉 而丽 刃办 仁仕 元一 冲油 未米 贵费 令分 令合 遂逐 吉士 土七 '
                           '即朗 丑亚 旺肝 旺肚 又艾 乎平 巳已 己已 亥玄 丁下 柱桂 坏壤 皆肯 力办 弱雾 阳肠 绶杀 财助 为篇 为鸳 为禽 众案 与奥 仿做 凋周 泄澳 纲网').split()))
PENDING = len(sys.argv) > 3 and sys.argv[3] == 'pending'
def known(e, o):
    return len(e) == len(o) and all(a == b or (a, b) in OCR_CONFUSE or (a, b) in OCR_MORE or (a, b) in YITI for a, b in zip(e, o))
d = json.load(open(f'{S}/vdiff.json'))['diffs']
if PENDING:
    xs = [x for x in d if x['kind'] == 'sub' and x.get('vote') == '待看' and not known(x['e'], x['ocr'])]
else:
    xs = [x for x in d if x['kind'] == 'sub' and x.get('vote') == 'E错' and (x['e'], x['ocr']) not in OCR_CONFUSE]
imgs = {}
cells = []
for i, x in enumerate(xs):
    n = x['scan']
    if n not in imgs:
        imgs[n] = Image.open(f'{S}/r300/p{n:03d}.png').convert('L')
    a = min(b[0] for b in x['boxes']); t = min(b[1] for b in x['boxes'])
    c = max(b[2] for b in x['boxes']); e = max(b[3] for b in x['boxes'])
    # 上下各带一个字距，看上下文
    g = imgs[n].crop((a - 6, t - 90, c + 6, e + 90))
    GH = 150 if PENDING else 200
    s = GH / max(g.height, 1)
    cells.append((i, x, g.resize((max(1, int(g.width * s)), GH))))
json.dump([{'k': i, 'scan': x['scan'], 'e_page': x['e_page'], 'e_pos': x['e_pos'], 'e': x['e'], 'ocr': x['ocr'], 'ctx': x['ctx']} for i, x, _ in cells],
          open(out + '.json', 'w'), ensure_ascii=False)
per, cw, ch, nc = (80, 94, 200, 16) if PENDING else (48, 125, 260, 12)
GH = 150 if PENDING else 200
for k in range(0, len(cells), per):
    grp = cells[k:k + per]
    sheet = Image.new('L', (cw * nc, ch * (per // nc)), 255)
    dr = ImageDraw.Draw(sheet)
    for j, (i, x, g) in enumerate(grp):
        X = (j % nc) * cw; Y = (j // nc) * ch
        sheet.paste(g, (X + 4, Y))
        dr.text((X + 2, Y + GH + 4), f"{i} {x['e']}/{x['ocr']}", font=FONT, fill=0)
        dr.text((X + 2, Y + GH + 24), x['ctx'][5:11], font=FONT, fill=0)
    sheet.save(f'{out}_{k // per:02d}.png')
print(len(d), 'subs E错 remaining', len(cells))
