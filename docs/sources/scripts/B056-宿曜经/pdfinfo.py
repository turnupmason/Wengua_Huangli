"""B056《宿曜经》S1：两个 PDF 的 sha256、字节、页数、每页文字层字数、页脚印码、图片、CBETA 红字修订、两文件文字层是否相同。
用法：python -X utf8 -P -E pdfinfo.py [底本.pdf] [对勘本.pdf]
AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import sys, hashlib, re
import fitz  # PyMuPDF
A = sys.argv[1] if len(sys.argv) > 1 else '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/宿曜经.pdf'
B = sys.argv[2] if len(sys.argv) > 2 else '/Users/masonliu/Desktop/Mac数据/Downloads里的书/T21n1299.pdf'

def info(p):
    raw = open(p, 'rb').read()
    d = fitz.open(p)
    pages = []
    for i, pg in enumerate(d):
        t = pg.get_text()
        # 页脚印码：页面最下方单独一行的数字
        foot = None
        for b in pg.get_text('dict')['blocks']:
            if b['type'] == 0 and b['bbox'][1] > pg.rect.height * 0.9:
                s = ''.join(sp['text'] for l in b['lines'] for sp in l['spans']).strip()
                if s.isdigit(): foot = int(s)
        if foot is None:  # 文字少的页（目次、编辑说明）印码在首行
            m = re.match(r'\s*(\d+)\n', t)
            foot = int(m.group(1)) if m else None
        red = [sp['text'] for b in pg.get_text('dict')['blocks'] if b['type'] == 0
               for l in b['lines'] for sp in l['spans'] if sp['color'] == 0xff0000]
        pages.append(dict(n=i + 1, chars=len(re.sub(r'\s', '', t)), foot=foot, imgs=len(pg.get_images()), red=red, text=t))
    return dict(path=p, bytes=len(raw), sha=hashlib.sha256(raw).hexdigest(), n=d.page_count, meta=d.metadata, pages=pages)

a, b = info(A), info(B)
for x in (a, b):
    print(x['path']); print('  bytes', x['bytes'], 'sha256', x['sha'], 'pages', x['n'])
    print('  meta', {k: x['meta'][k] for k in ('title', 'author', 'creator', 'creationDate', 'modDate')})
print('同一文件（sha256 相同）:', a['sha'] == b['sha'])
print('逐页文字层相同:', all(p['text'] == q['text'] for p, q in zip(a['pages'], b['pages'])))
bad = [p['n'] for p in a['pages'] if p['n'] > 1 and p['foot'] != p['n'] - 1]
print('页脚印码＝PDF 页−1 不合的页:', bad, '（P1 封面无印码）')
print('无文字层页:', [p['n'] for p in a['pages'] if p['chars'] < 5])
print('含图页:', [(p['n'], p['imgs']) for p in a['pages'] if p['imgs']])
print('CBETA 红字修订:', [(p['n'], p['red']) for p in a['pages'] if p['red']])
full = ''.join(p['text'] for p in a['pages'])
print('大正藏页栏标记（如 p0387a、387a）出现次数:', len(re.findall(r'p0\d{3}[abc]|\b3[89]\d[abc]\d', full)))
for p in a['pages']:
    print(f"  P{p['n']:02d} 印码 {p['foot']} 字数 {p['chars']} 图 {p['imgs']}")
