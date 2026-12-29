"""《梦林玄解》（B102）录文 → 机读数据。

读 docs/sources/books/B102/tr/vNN.txt（格式见 docs/sources/books/B102/录入规范.md），写：
  docs/sources/data/B102-menglin.json   全部条目（梦占各卷的「題」条，梦禳、梦原、梦徵各篇也按「題」分条）
  docs/sources/data/B102-pages.json     逐页：册、页、版心、标记段（供覆盖表与抽查）
用法：python3 build.py（在仓库任意目录运行均可）。只用标准库。
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
TR = os.path.join(ROOT, 'docs/sources/books/B102/tr')
DATA = os.path.join(ROOT, 'docs/sources/data')
TAGS = '版心 封面 空白 集 卷 署 部 題 等 占 解 例 注 法 咒 符 圖 目 文 核'.split()
# 扫描时重拍的半叶：整页与前面某页逐字相同，只留在逐页录文里，不再分条（值为与之相同的页）
DUP = {'v29p061': 'v29p059'}
# 疑缺叶：这一页之前少了一叶，页首那段的题在缺叶里（叶码十九跳到廿一）
GAP_BEFORE = {'v12p040'}
BODY = {'等', '占', '解', '例', '注', '法', '咒', '符', '圖', '文'}


def parse_vol(path):
    """返回 [(page, [(tag, cont, text)])]，并检查格式。"""
    pages, cur, errs = [], None, []
    for n, line in enumerate(open(path, encoding='utf-8').read().splitlines(), 1):
        if not line.strip():
            continue
        m = re.match(r'^# p(\d{3})\s*$', line)
        if m:
            cur = (int(m.group(1)), [])
            pages.append(cur)
            continue
        m = re.match(r'^(\S+?)(＋?)｜(.*)$', line)
        if not m or cur is None or m.group(1) not in TAGS:
            errs.append(f'{os.path.basename(path)}:{n}: 不合格式：{line[:40]}')
            continue
        cur[1].append((m.group(1), bool(m.group(2)), m.group(3).strip()))
    return pages, errs


def volnum(v):
    return f'v{v:02d}'


def main():
    files = sorted(f for f in os.listdir(TR) if re.match(r'^v\d{2}\.txt$', f))
    allpages, errs = [], []
    for f in files:
        v = int(f[1:3])
        pages, e = parse_vol(os.path.join(TR, f))
        errs += e
        for p, segs in pages:
            allpages.append({'v': v, 'p': p, 'segs': segs})
    # 逐页校验：页序连续、每页以「核」收尾
    byv = {}
    for pg in allpages:
        byv.setdefault(pg['v'], []).append(pg['p'])
    for v, ps in byv.items():
        if ps != list(range(1, len(ps) + 1)):
            errs.append(f'{volnum(v)}: 页序不连续 {ps[:3]}…')
    for pg in allpages:
        if not pg['segs'] or pg['segs'][-1][0] != '核':
            errs.append(f"{volnum(pg['v'])}p{pg['p']:03d}: 没有以「核｜」收尾")

    # 分条：卷、集、部随页向后延续；版心上的部名（卷次后的那个词）当作部
    entries, state, last = [], {'ji': '', 'juan': '', 'bu': '', 'lei': ''}, None
    for pg in allpages:
        where = f"{volnum(pg['v'])}p{pg['p']:03d}"
        if where in DUP:
            last = None  # 下一页开头接续的半句（缺叶之后）没有题，也不接到重拍页上
            state['gap'] = True
            continue
        if where in GAP_BEFORE:
            last = None
            state['gap'] = True
        for i, (tag, cont, text) in enumerate(pg['segs']):
            if i > 1:
                state['gap'] = False
            if tag == '版心':
                m = re.search(r'卷之?([一二三四五六七八九十首]+)\s*(\S+)?', text)
                if m:
                    state['juanbx'] = m.group(1)
                continue
            if tag in ('核', '空白', '封面', '署'):
                continue
            if tag == '集':
                state['ji'] = text
                last = None
                continue
            if tag == '卷':
                if not text.startswith('夢林玄解'):
                    continue  # 总目里的卷次行
                if not re.search(r'[終终]$', text):
                    state['juan'], state['bu'], state['lei'] = text, '', ''
                last = None
                continue
            if tag == '部':
                t = text.lstrip('○ 　')
                if re.search(r'類$', t) or re.search(r'(季|分|至|日)夢$', t):  # 甘德图的时令、干支标目当类，部留作横行大类
                    state['lei'] = t
                else:
                    state['bu'], state['lei'] = re.split(r'[　 ]', t)[0], ''
                last = None
                continue
            if tag == '題' and not (cont and last):
                last = {'id': f'{where}-{len([e for e in entries if e["pages"][0] == where and not e["id"].endswith("-0")]) + 1}', 'ji': state['ji'], 'juan': state['juan'],
                        'bu': state['bu'], 'lei': state['lei'], 'title': text, 'deng': '', 'parts': [], 'pages': [where]}
                entries.append(last)
                continue
            if last is None and (cont or where in GAP_BEFORE) and tag in ('占', '解', '例') and state.get('gap'):
                # 缺叶之后接续的半段：题在缺叶里，另立一条，题记作「（题在缺叶）」
                last = {'id': f'{where}-0', 'ji': state['ji'], 'juan': state['juan'], 'bu': state['bu'], 'lei': state['lei'],
                        'title': '（题在缺叶）', 'deng': '', 'parts': [], 'pages': [where]}
                entries.append(last)
            if last is None:
                continue  # 序、目录等不在条目里的正文，留在 pages.json
            if where not in last['pages']:
                last['pages'].append(where)
            if tag == '題':  # 跨页的标题
                last['title'] += text
            elif tag == '等':
                last['deng'] += text
            elif cont and last['parts'] and last['parts'][-1][0] == tag:
                last['parts'][-1][1] += text
            else:
                last['parts'].append([tag, text])
    out = {
        'book': 'B102',
        'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。逐页看图录文，繁体照录，标点按原书圈点与文义所加；〔X?〕为推读字，□为不可辨。parts 为 [标记, 文字]：占＝占曰，解＝解说，例＝梦例，注＝小注，法＝禳法，咒＝咒祝，文＝正文。pages 为「册p页」。',
        'entries': entries,
    }
    with open(os.path.join(DATA, 'B102-menglin.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
    with open(os.path.join(DATA, 'B102-pages.json'), 'w', encoding='utf-8') as f:
        json.dump([{'v': p['v'], 'p': p['p'], 'segs': [[t + ('＋' if c else ''), s] for t, c, s in p['segs']]} for p in allpages], f, ensure_ascii=False, indent=0)
    if len(sys.argv) > 2 and sys.argv[1] == '--dump':
        for e in entries:
            if e['pages'][0].startswith(sys.argv[2]):
                print(json.dumps(e, ensure_ascii=False))
        return 0
    print(f'{len(files)} 册、{len(allpages)} 页、{len(entries)} 条')
    for e in errs[:50]:
        print('！', e)
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())
