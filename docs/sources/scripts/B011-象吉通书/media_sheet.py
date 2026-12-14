# B011 docx 内嵌图片 → 抽出 + 拼成带编号的缩略图总览（人工逐张过目用；输出只放本机草稿区）。
# 运行：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/media_sheet.py <docx 目录> <输出目录> [最小面积=20000]
# 每页角上的佛像饰图自动剔除（decor）；其余图列入 <输出>/images-<册>.tsv（段号、图名、宽、高）。
# 输出：<输出>/media/<册>/imageN.*（原图）、<输出>/sheet/<册>-NN.png（每张 6×5 格，格下写图名、宽×高、所在段号）
import os, re, sys, zipfile
import pymupdf as fitz
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from extract import BOOK, paras  # noqa: E402

def decor(name, pm):  # 每页角上的佛像饰图（jpeg，约 100–160×183–202，偏暗）：不是书的内容
    if not name.endswith('.jpeg') or not (100 <= pm.width <= 160 and 183 <= pm.height <= 202):
        return False
    g = fitz.Pixmap(fitz.csGRAY, pm) if pm.n > 1 else pm
    s = g.samples
    return sum(1 for b in s if b < 100) / len(s) > 0.3


src, out = Path(sys.argv[1]), Path(sys.argv[2])
MIN = int(sys.argv[3]) if len(sys.argv) > 3 else 20000
for vol, (fn, _, _) in BOOK.items():
    z = zipfile.ZipFile(src / fn)
    rels = z.read('word/_rels/document.xml.rels').decode()
    rid = {}
    for m in re.finditer(r'<Relationship [^>]*>', rels):
        a = dict(re.findall(r'(\w+)="([^"]*)"', m.group(0)))
        rid[a['Id']] = a['Target'].split('/')[-1]
    where = {}
    for i, (_, _, imgs) in enumerate(paras(z.read('word/document.xml')), 1):
        for r in imgs:
            where.setdefault(rid.get(r, r), i)
    md = out / 'media' / vol
    md.mkdir(parents=True, exist_ok=True)
    items = []
    for info in z.infolist():
        if 'media/' not in info.filename or info.filename.endswith('/'):
            continue
        name = info.filename.split('/')[-1]
        p = md / name
        if not p.exists():
            p.write_bytes(z.read(info))
        try:
            pm = fitz.Pixmap(str(p))
        except Exception:
            continue
        if pm.width * pm.height >= MIN and not decor(name, pm):
            items.append((where.get(name, 0), name, pm.width, pm.height))
    items.sort()
    with open(out / f'images-{vol}.tsv', 'w', encoding='utf-8') as o:
        for it in items:
            o.write('\t'.join(map(str, it)) + '\n')
    sd = out / 'sheet'
    sd.mkdir(parents=True, exist_ok=True)
    per = 30
    for k in range(0, len(items), per):
        doc = fitz.open()
        page = doc.new_page(width=1200, height=1250)
        for j, (para, name, w, h) in enumerate(items[k:k + per]):
            x, y = (j % 6) * 200, (j // 6) * 250
            s = min(190 / w, 220 / h)
            page.insert_image(fitz.Rect(x + 5, y + 2, x + 5 + w * s, y + 2 + h * s), filename=str(md / name))
            page.insert_text((x + 5, y + 240), f'{name} {w}x{h} p{para}', fontsize=9)
        page.get_pixmap(dpi=72).save(str(sd / f'{vol}-{k // per:02d}.png'))
    print(vol, len(items), '张 ≥', MIN)
