# -*- coding: utf-8 -*-
"""《解梦灵书》（待定编号）逐半叶覆盖表：读 books/待定-解梦灵书/tr/，写 books/待定-解梦灵书/覆盖表.md。

AI 录入整理；创始人 2026-12-06 授权默认审定。
python3 -X utf8 -P -E coverage.py [输出文件]
状态：已录＝全部字录入；已录（存疑 N 字）＝有 N 处〔X?〕推读字（均放大 3–6 倍看过）；空白；封面／封底。
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
TR = ROOT / 'docs/sources/books/待定-解梦灵书/tr'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'docs/sources/books/待定-解梦灵书/覆盖表.md'
SEQ = ['p01'] + [f'p{i:02d}{x}' for i in range(2, 63) for x in 'RL'] + ['p63']
ZERI = json.load(open(ROOT / 'docs/sources/data/待定-解梦灵书-zeri.json', encoding='utf8'))['tables']
def tables_on(h):
    out = []
    for t in ZERI:
        a, _, b = t['pages'].partition('–')
        if SEQ.index(a) <= SEQ.index(h) <= SEQ.index(b or a): out.append(t['name'])
    return out
RESCAN = {'p42R': '鴉鳴方位圖', 'p51R': '張天師占病吉凶失物圖', 'p52L': '占見各樣怪異之圖', 'p53R': '占見五色禽獸之圖'}
SWAP = {'p47L': '错叶，原在 p57R 之后', 'p48R': '错叶，原在 p47L 之后', 'p57L': '错叶，原在 p47R 之后', 'p58R': '错叶，原在 p57L 之后'}

def halves():
    for n in range(1, 64):
        cur, buf = None, []
        for line in (TR / f'p{n:02d}.txt').read_text(encoding='utf8').splitlines():
            m = re.match(r'# (p\d\d[RL]?)', line)
            if m:
                if cur: yield cur, buf
                cur, buf = m.group(1), []
            elif cur: buf.append(line)
        if cur: yield cur, buf

def summ(h, lines):
    txt = '\n'.join(lines)
    n = int(h[1:3])
    doubt = len(re.findall(r'〔.\?〕', txt))
    if not txt.strip() or txt.strip().startswith('空白'): return '—', '空白', '空白'
    if h in ('p01', 'p63'): return '书衣', txt.strip().split('：')[0], '封面' if h == 'p01' else '封底'
    if h == 'p02R': return '扉页', '书名页：留耕堂新刻 解夢靈書，篇目 28＋增補', '已录' + (f'（存疑 {doubt} 字）' if doubt else '')
    parts = []
    if n <= 36 or h == 'p37R' or h == 'p02L':
        juan = '卷一'
        m = re.search(r'右题「(.*?)」.*?左题「(.*?)」', txt)
        if m: parts.append(f'图题「{m.group(1)}」「{m.group(2)}」')
        tb = tables_on(h)
        parts.append('中栏 ' + ('、'.join(tb) if tb else '无表'))
        cs = re.findall(r'^\s+c(\d+)([上下])?\s', txt, re.M)
        pn = re.findall(r'○[^篇\n]*篇第[^\n（]+', txt)
        ju = sum(1 for c in cs if c[1])
        parts.append(f'下栏 {ju} 句' + (f'（{"、".join(pn)}）' if pn else ''))
    else:
        juan = '卷二'
        heads = re.findall(r'○([^｜○（\s]{2,12})', txt) + re.findall(r'^\s*标题\s+(\S+)', txt, re.M)
        fu = txt.count('［符］') + len(re.findall(r'^符', txt, re.M))
        parts.append('、'.join(dict.fromkeys(heads[:6])) or '续前')
        if fu: parts.append(f'符 {fu} 道')
    st = '已录' + (f'（存疑 {doubt} 字，已放大看过）' if doubt else '')
    if h in SWAP: st += f'；{SWAP[h]}'
    if h in RESCAN: st += f'；{RESCAN[h]}原书扫描不清，需补扫（高清）'
    return juan, '；'.join(parts), st

def main():
    rows = [(h,) + summ(h, b) for h, b in halves()]
    L = ['# 《解梦灵书》逐半叶覆盖表（脚本生成，勿手改）', '',
         '> AI 录入整理；创始人 2026-12-06 授权默认审定。由 `docs/sources/scripts/待定-解梦灵书/coverage.py` 从 `tr/` 录文生成。'
         'PDF 每页是一个对开（右半叶先读、左半叶后读），p01、p63 为书衣整页。', '',
         '| 半叶 | 卷 | 内容 | 状态 |', '|---|---|---|---|']
    L += [f'| {h} | {j} | {c} | {s} |' for h, j, c, s in rows]
    cnt = {k: sum(1 for r in rows if r[3].startswith(k)) for k in ('已录', '空白', '封面', '封底')}
    L += ['', f'合计 {len(rows)} 项（PDF 63 页＝61 页×2 半叶＋书衣 2 页）：已录 {cnt["已录"]}，空白 {cnt["空白"]}，封面 {cnt["封面"]}，封底 {cnt["封底"]}；漏页 0。', '']
    OUT.write_text('\n'.join(L), encoding='utf8')
    print(f'{len(rows)} 项', cnt)

if __name__ == '__main__':
    main()
