"""B081《中华择吉》机读表构建（S4）。
1. 把知识库 docs/knowledge/zeri/B081-中华择吉.md 正文里每一张表（看图录入、已逐格对图，见 books/B081.md 第四节）
   按章抽成 docs/sources/data/B081-chNN-tables.json：{id, chapter, title, pdf, book, kind, header, rows}。
   kind：「照录」＝格内为书中原字（可逐格对图）；「转述」＝格内为整理者概括（现代著作只录要点，不逐格）；
         「整理者归纳」＝整理者跨章汇总，非书中原表。
2. 给 docs/sources/data/B081-*.json（含旧有 jiaqu-anzang、qifu60、rishen 三份）各生成同名 .txt 人读版。
用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B081-中华择吉/build.py
"""
import glob, json, os, re, unicodedata

MD = 'docs/knowledge/zeri/B081-中华择吉.md'
OUT = 'docs/sources/data/'
SRC = '李少林主编《中华民俗文化——中华择吉》，内蒙古人民出版社 2006；AI 看图录入整理，创始人 2026-12-06 授权默认审定'
CH = {1: 'yuanliu', 2: 'rumen', 3: 'zejishu', 4: 'lizhu', 5: 'yinshi', 6: 'hunyin', 7: 'sangzang', 8: 'jieri', 9: 'minsu', 10: 'pingjia'}
CN = '一二三四五六七八九十'
PARAPHRASE = ('意译', '解读', '要旨', '要点', '释义', '说明', '附注', '效验', '做法', '俗信', '主要习俗', '冲突', '断语', '物象', '定义')
# 看图核过后按表逐一定性（id 按章内顺序，见 books/B081.md 第四节）
KIND_FIX = {'B081-01-10': '照录', 'B081-07-01': '照录', 'B081-09-04': '转述', 'B081-09-05': '照录（附整理者解读列）',
            'B081-06-03': '整理者推算（据 p153 口诀，非书中印出）', 'B081-06-11': '整理者推算（据 p158 口诀，非书中印出）',
            'B081-03-06': '照录（(2)末行至(9)的数字为整理者按减一推补，五行照印）', 'B081-03-14': '转述（宿、曜、禽照录，歌诀只录要旨）'}
PAGE_FIX = {'B081-02-12': [49, 49], 'B081-02-13': [47, 51], 'B081-04-16': [109, 110], 'B081-05-01': [112, 117],
            'B081-05-02': [117, 120], 'B081-05-03': [122, 122], 'B081-05-04': [123, 123], 'B081-05-05': [124, 124],
            'B081-05-06': [124, 125], 'B081-05-07': [126, 127], 'B081-05-08': [127, 127], 'B081-05-09': [128, 128],
            'B081-05-10': [129, 129], 'B081-05-11': [128, 129], 'B081-05-13': [137, 137], 'B081-05-14': [139, 139],
            'B081-06-01': [144, 144], 'B081-09-04': [210, 210]}
ORGANIZER = ('用事规则提炼', '神煞冲突汇总', '节日日期速查')


def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]


def page_of(text):
    m = re.search(r'(?:PDF|p\.?)\s*(\d+)(?:\s*[–-]\s*(\d+))?', text)
    if not m:
        return None
    a = int(m.group(1)); b = int(m.group(2) or a)
    if b < a:  # 「p.92–93」之类简写
        b = a
    return [a, b]


def extract():
    L = open(MD, encoding='utf-8').read().splitlines()
    start = next(i for i, l in enumerate(L) if l.startswith('## 前置部分'))
    chap, heads, tables = 0, {}, []
    i = start
    while i < len(L):
        l = L[i]
        m = re.match(r'^## 第(.+?)章', l)
        if m:
            chap = CN.index(m.group(1)) + 1 if len(m.group(1)) == 1 else 10
            heads = {2: l}
        elif l.startswith('## '):
            heads = {2: l}
            if '书末附页' in l:
                chap = 10
        elif re.match(r'^#{3,4} ', l):
            lv = len(l.split()[0])
            heads = {k: v for k, v in heads.items() if k < lv}
            heads[lv] = l
        if l.lstrip().startswith('|') and not L[i - 1].lstrip().startswith('|'):
            j = i
            while j < len(L) and L[j].lstrip().startswith('|'):
                j += 1
            block = [cells(x) for x in L[i:j] if not re.match(r'^\|[\s|:-]+\|$', x.strip())]
            # 表前最近一句「表：……」作表名补充
            cap = next((L[k].strip() for k in range(i - 1, max(i - 4, 0), -1) if L[k].startswith('表')), '')
            title = ' / '.join(h.lstrip('#').strip() for _, h in sorted(heads.items()))
            if cap:
                title += ' / ' + cap
            pg = page_of(cap) or page_of(heads.get(max(heads), '')) or page_of(title)
            hdr = block[0]
            kind = '整理者归纳' if any(o in title for o in ORGANIZER) else (
                '转述' if any(p in h for h in hdr for p in PARAPHRASE) else '照录')
            tables.append({'chapter': chap, 'title': title, 'md_line': i + 1, 'pdf': pg,
                           'book': [p - 11 for p in pg] if pg and pg[0] >= 12 else None,
                           'kind': kind, 'header': hdr, 'rows': block[1:]})
            i = j
            continue
        i += 1
    return tables


def width(s):
    return sum(2 if unicodedata.east_asian_width(c) in 'WF' else 1 for c in s)


def pad(s, w):
    return s + ' ' * (w - width(s))


def grid(header, rows):
    rows = [[str(c) for c in r] for r in rows]
    n = max(len(header), *(len(r) for r in rows)) if rows else len(header)
    allr = [list(header) + [''] * (n - len(header))] + [r + [''] * (n - len(r)) for r in rows]
    ws = [max(width(r[k]) for r in allr) for k in range(n)]
    out = ['  '.join(pad(c, ws[k]) for k, c in enumerate(r)).rstrip() for r in allr]
    out.insert(1, '  '.join('-' * w for w in ws))
    return out


def render(obj, name, depth=0):
    """通用人读版：标量一行；list[str] 一行；dict[str→标量/list] 两列表；list[dict]/dict[str→dict] 成表。"""
    ind = '  ' * depth
    if isinstance(obj, (str, int, float)) or obj is None:
        return [f'{ind}{name}：{obj}']
    if isinstance(obj, list) and all(not isinstance(x, (dict, list)) for x in obj):
        return [f'{ind}{name}：' + '、'.join(map(str, obj))]
    if isinstance(obj, list) and all(isinstance(x, dict) for x in obj):
        keys = list(dict.fromkeys(k for x in obj for k in x))
        return [f'{ind}【{name}】'] + [ind + r for r in grid(keys, [[fmt(x.get(k, '')) for k in keys] for x in obj])]
    if isinstance(obj, dict) and obj and all(isinstance(v, dict) for v in obj.values()) and \
            all(not isinstance(w, (dict,)) for v in obj.values() for w in v.values()):
        keys = list(dict.fromkeys(k for v in obj.values() for k in v))
        return [f'{ind}【{name}】'] + [ind + r for r in grid([''] + keys, [[k] + [fmt(v.get(c, '')) for c in keys] for k, v in obj.items()])]
    if isinstance(obj, dict) and all(not isinstance(v, dict) for v in obj.values()):
        return [f'{ind}【{name}】'] + [ind + r for r in grid(['项', '值'], [[k, fmt(v)] for k, v in obj.items()])]
    out = [f'{ind}【{name}】']
    for k, v in (obj.items() if isinstance(obj, dict) else enumerate(obj)):
        out += render(v, str(k), depth + 1)
    return out


def fmt(v):
    if isinstance(v, list):
        return '、'.join(fmt(x) for x in v)
    if isinstance(v, dict):
        return '；'.join(f'{k}:{fmt(x)}' for k, x in v.items())
    return str(v)


def txt_for(path):
    d = json.load(open(path, encoding='utf-8'))
    lines = [f'# {os.path.basename(path)} 人读版（由 docs/sources/scripts/B081-中华择吉/build.py 从 json 生成，勿手改）', '']
    if 'tables' in d:
        for k in ('source', 'chapter', 'note'):
            if k in d:
                lines.append(f'{k}：{d[k]}')
        for t in d['tables']:
            pg = f"PDF {t['pdf'][0]}–{t['pdf'][1]}（书 {t['book'][0]}–{t['book'][1]}）" if t.get('book') else (f"PDF {t['pdf']}" if t.get('pdf') else '')
            lines += ['', f"■ {t['id']}　{t['title']}", f"  出处页：{pg}　性质：{t['kind']}"]
            lines += ['  ' + r for r in grid(t['header'], t['rows'])]
    else:
        for k, v in d.items():
            lines += render(v, k)
            lines.append('')
    open(path[:-5] + '.txt', 'w', encoding='utf-8', newline='\n').write('\n'.join(lines).rstrip() + '\n')


def main():
    tabs = extract()
    by = {}
    for t in tabs:
        by.setdefault(t['chapter'], []).append(t)
    for c, ts in sorted(by.items()):
        for k, t in enumerate(ts, 1):
            t['id'] = tid = f'B081-{c:02d}-{k:02d}'
            del t['chapter']
            t['kind'] = KIND_FIX.get(tid, t['kind'])
            if tid in PAGE_FIX:
                t['pdf'] = PAGE_FIX[tid]; t['book'] = [p - 11 for p in t['pdf']]
            t = {k2: t[k2] for k2 in ('id', 'title', 'pdf', 'book', 'kind', 'md_line', 'header', 'rows')}
            ts[k - 1] = t
        name = f'{OUT}B081-ch{c:02d}-{CH.get(c, "qianzhi") if c else "qianzhi"}.json'
        json.dump({'source': SRC, 'chapter': c,
                   'note': '每表一项；rows 照知识库表格（已逐格对图，见 books/B081.md）；格内括注为整理者校记；疑误结论见 books/B081.md 第六节',
                   'tables': ts}, open(name, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
        print(name, len(ts), '表', sum(len(t['rows']) for t in ts), '行')
    for p in sorted(glob.glob(OUT + 'B081-*.json')):
        txt_for(p)
        print('txt', p[:-5] + '.txt')
    from collections import Counter
    allt = [t for c in by.values() for t in c]
    print('合计', len(allt), '表', dict(Counter(t['kind'].split('（')[0] for t in allt)))


if __name__ == '__main__':
    main()
