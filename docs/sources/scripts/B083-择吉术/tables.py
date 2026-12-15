r"""B083《择吉术》表格机读（S4）：
1. 把整理稿 docs/knowledge/zeri/B083-择吉术-{1,2,3}-*.md 里每一张表（2026-12-06 逐页看图录入的原表）抽成 JSON，按书的段落分文件：
   B083-biao-1-zhushu.json（第一部诸术，PDF 24–129）
   B083-biao-2-jiri.json（吉日选择术与民间禁忌，PDF 130–147）
   B083-biao-2-benyuan.json（协纪选·题解、本原一二，PDF 148–181）
   B083-biao-2-yili.json（协纪选·义例一至六，PDF 182–267）
   B083-biao-2-yiji.json（协纪选·宜忌、用事、附录中未进 B083-xieji-fulu.json 的表，PDF 268–320）
   B083-biao-3-qinxing-bu.json（禽星易见中未进 B083-qinxing.json 的表）
   每表记：编号、所在节、PDF 页、书页（=PDF−23）、表头、各行、表前说明（含「推」「笔记者」字样者标 derived=true，表示整理者按书中规则推出、非原书印出）。
2. 为全部 docs/sources/data/B083-*.json（含 2026-12-06 已有的 qinxing、xieji-fulu、xieji-yongshi）生成同名 .txt 人读版（表名、出处页、表格对齐）。
用法：python -X utf8 -P -E tables.py   （在仓库任意目录跑；路径按本文件位置推）
AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, re, unicodedata
from pathlib import Path
R = Path(__file__).resolve().parents[4]
K = R / 'docs/knowledge/zeri'; D = R / 'docs/sources/data'
SRC = '古木撰《择吉术（白话解）》（海洋出版社，1993.12；台账 B083）；整理稿 docs/knowledge/zeri/B083-择吉术-*.md 逐页看图录入；AI 录入整理，创始人 2026-12-06 授权默认审定'
PART = {1: '1-诸术', 2: '2-吉日与协纪', 3: '3-禽星易见'}

def page_of(h):
    m = re.search(r'PDF\s*p?\.?\s*(\d+)(?:\s*[–-]\s*(\d+))?', h) or re.search(r'(?<![书\d])p\.?\s?(\d+)(?:\s*[–-]\s*(\d+))?', h)
    if m: a = int(m.group(1)); return (a, int(m.group(2)) if m.group(2) else a)
    m = re.search(r'书\s*p?\.?\s*(\d+)(?:\s*[–-]\s*(\d+))?', h)
    if m: a = int(m.group(1)) + 23; return (a, int(m.group(2)) + 23 if m.group(2) else a)
    return None

def tables(part):
    L = (K / f'B083-择吉术-{PART[part]}.md').read_text(encoding='utf-8').splitlines()
    out, heads, pg, i = [], {}, None, 0
    while i < len(L):
        ln = L[i]; m = re.match(r'^(#+) (.*)', ln)
        if m:
            lv = len(m.group(1)); heads = {k: v for k, v in heads.items() if k < lv}; heads[lv] = m.group(2).strip()
            p = page_of(m.group(2)); pg = p or pg
            if ln.startswith('## 附二'): break
        if ln.startswith('|') and i + 1 < len(L) and re.match(r'^\|[\s:|-]+\|$', L[i + 1].strip()):
            hdr = [c.strip() for c in ln.strip().strip('|').split('|')]; rows = []; j = i + 2
            while j < len(L) and L[j].startswith('|'):
                rows.append([c.strip() for c in L[j].strip().strip('|').split('|')]); j += 1
            ctx = [x.strip() for x in L[max(0, i - 3):i] if x.strip() and not x.startswith('#')][-2:]
            after = L[j].strip() if j < len(L) and L[j].strip().startswith(('（', '(')) else ''
            sec = ' / '.join(heads[k] for k in sorted(heads))
            blob = ' '.join(ctx + [after, sec])
            out.append({'section': sec, 'leaf': heads[max(heads)] if heads else '', 'pdf': list(pg) if pg else None,
                        'book': [pg[0] - 23, pg[1] - 23] if pg and pg[0] > 23 else None,
                        'context': ctx, 'note': after, 'header': hdr, 'rows': rows,
                        'derived': bool(re.search(r'推出|推算|按.{0,8}推|笔记者|整理者补|自推|（推）', blob))})
            i = j; continue
        i += 1
    return out

def dump(name, pages, note, tabs):
    for k, t in enumerate(tabs, 1): t['id'] = f'{name[5:-5]}-{k:03d}'
    obj = {'source': SRC, 'pages': pages, 'note': note, 'count': len(tabs),
           'tables': [{'id': t['id'], **{k: v for k, v in t.items() if k != 'id'}} for t in tabs]}
    (D / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print(name, len(tabs))

if __name__ == '__main__':
    t1, t2, t3 = tables(1), tables(2), tables(3)
    fulu = json.loads((D / 'B083-xieji-fulu.json').read_text(encoding='utf-8'))['sections']
    qin = json.loads((D / 'B083-qinxing.json').read_text(encoding='utf-8'))['sections']
    P = lambda t: (t['pdf'] or [0])[0]
    NOTE = '表格照整理稿原样（整理稿逐格看图录入）；derived=true 为整理者按书中规则推出或补足的表，不是原书印出的；印误在格内括注，结论见 docs/sources/books/B083/yiwu.md。'
    dump('B083-biao-1-zhushu.json', 'PDF 24–129（书 1–106）', NOTE, t1)
    dump('B083-biao-2-jiri.json', 'PDF 130–147（书 107–124）', NOTE, [t for t in t2 if P(t) < 148])
    dump('B083-biao-2-benyuan.json', 'PDF 148–181（书 125–158）', NOTE, [t for t in t2 if 148 <= P(t) < 182])
    dump('B083-biao-2-yili.json', 'PDF 182–267（书 159–244）', NOTE, [t for t in t2 if 182 <= P(t) < 268])
    dump('B083-biao-2-yiji.json', 'PDF 268–320（书 245–297）；附录中已在 B083-xieji-fulu.json 的表不重出', NOTE,
         [t for t in t2 if P(t) >= 268 and t['leaf'].split(' ')[0] not in {k.split(' ')[0] for k in fulu}])
    dump('B083-biao-3-qinxing-bu.json', 'PDF 324–355（书 301–332）；已在 B083-qinxing.json 的节不重出', NOTE,
         [t for t in t3 if not set(t['section'].split(' / ')) & set(qin)])
    assert len(t1) + len(t2) + len(t3) == 78 + 235 + 41, (len(t1), len(t2), len(t3))
    import sys; sys.path.insert(0, str(Path(__file__).parent)); import txt; txt.main()
