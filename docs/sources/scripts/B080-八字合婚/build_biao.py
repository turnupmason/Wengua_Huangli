# B080《八字合婚》逐页稿里的全部表格 → 机读 docs/sources/data/B080-biao.json ＋ 同名 .txt，并自检可推算的表。
# 逐页稿（docs/knowledge/bazi/B080/逐页-*.md）是看图逐格录的；本脚本把其中每一张 Markdown 表原样抽出（页码、表前说明、表头、各行），
# 不改字；五份专题 json（hehun、jichu、peihun、shensha、zhengge）已收的表在 in_json 字段注明。
# 用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B080-八字合婚/build_biao.py
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
KB = os.path.join(ROOT, 'docs', 'knowledge', 'bazi', 'B080')
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]

# 已进专题 json 的表（页 → 文件:键）
IN_JSON = {
    'p038': 'B080-hehun:nayin_hehun', 'p039': 'B080-hehun:nayin_hehun', 'p043': 'B080-hehun:lvcai_jiugong', 'p044': 'B080-hehun:lvcai_jiugong',
    'p046': 'B080-hehun:huasha_fangwei', 'p065': 'B080-jichu:changsheng', 'p070': 'B080-jichu:nayin', 'p085': 'B080-jichu:canggan',
    'p101': 'B080-jichu:taici', 'p133': 'B080-zhengge:table', 'p223': 'B080-peihun', 'p224': 'B080-peihun:pei_hun_nian',
    'p225': 'B080-peihun:pei_hun_nian', 'p226': 'B080-peihun:pei_hun_nian', 'p227': 'B080-peihun:pei_hun_nian', 'p228': 'B080-peihun:pei_hun_nian',
}
IN_JSON.update({f'p{n:03d}': 'B080-shensha' for n in range(169, 193)})
# 表的来源：默认「原书表」；整理者自编的索引／汇总表不是原书的表（不对图）；原书是逐句或段落、逐页稿整理成表的另注
KIND = {('p056', '#'): '整理者索引（非原书表）', ('p122', '#'): '整理者索引（非原书表）', ('p230', '#'): '整理者汇总（非原书表）',
        ('p204', '本人日干'): '原书段落整理成表', ('p205', '本人日干'): '原书段落整理成表'}

def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]

def extract():
    tables = []
    for fn in sorted(os.listdir(KB)):
        if not fn.startswith('逐页-'): continue
        lines = open(os.path.join(KB, fn), encoding='utf-8').read().split('\n')
        page, cap = None, ''
        i = 0
        while i < len(lines):
            ln = lines[i]
            m = re.match(r'### (p\d{3})', ln)
            if m: page, cap = m.group(1), ''
            if ln.startswith('|') and i + 1 < len(lines) and re.match(r'^\|[\s:|-]+\|$', lines[i + 1]):
                head = cells(ln); rows = []
                j = i + 2
                while j < len(lines) and lines[j].startswith('|'):
                    rows.append(cells(lines[j])); j += 1
                tables.append({'id': f'T{len(tables) + 1:03d}', 'page': page, 'file': fn, 'caption': cap, 'head': head, 'rows': rows,
                               'in_json': IN_JSON.get(page, ''),
                               'kind': KIND.get((page, head[0]), '原书断语逐句整理成表' if head[0] == '#' or head[:2] == ['条件', '易患'] else '原书表')})
                i = j; continue
            if ln.strip() and not ln.startswith('|'): cap = re.sub(r'^[\s\-*#]+', '', ln).strip()[:120]
            i += 1
    return tables

R = []
def ok(name, cond, detail=''):
    R.append((name, bool(cond), detail))

def find(tables, page, first):
    return next(t for t in tables if t['page'] == page and t['head'][0] == first)

def check(tables):
    E = '木火土金水'; GE = dict(zip(G, '木木火火土土金金水水'))
    def shishen(day, g):
        rel = (E.index(GE[g]) - E.index(GE[day])) % 5
        same = G.index(day) % 2 == G.index(g) % 2
        return [('比肩', '劫财'), ('食神', '伤官'), ('偏财', '正财'), ('七杀', '正官'), ('偏印', '正印')][rel][0 if same else 1]
    t = find(tables, 'p112', '日干＼他干')
    bad = [(r[0], g) for r in t['rows'] for g, v in zip(t['head'][1:], r[1:]) if v != shishen(r[0], g)]
    ok('biao p112 十神表 10×10＝按生克阴阳推算', len(t['rows']) == 10 and not bad, f'不合 {bad}')
    t = find(tables, 'p094', '月/年干')
    bad = []
    for k, r in enumerate(t['rows']):
        for c, v in enumerate(r[1:]):
            start = (2 + 2 * c) % 10  # 甲己丙、乙庚戊、丙辛庚、丁壬壬、戊癸甲
            if v != G[(start + k) % 10] + Z[(2 + k) % 12]: bad.append((r[0], t['head'][c + 1], v))
    ok('biao p094 年上起月（五虎遁）12×5＝推算', len(t['rows']) == 12 and not bad, f'不合 {bad}')
    t = find(tables, 'p096', '时/日干')
    bad = [(r[0], t['head'][c + 1], v) for k, r in enumerate(t['rows']) for c, v in enumerate(r[1:]) if v != G[(2 * c + k) % 10] + Z[k]]
    ok('biao p096 日上起时（五鼠遁）12×5＝推算', len(t['rows']) == 12 and not bad, f'不合 {bad}')
    t = find(tables, 'p060', '四季')
    exp = {'春季': '木火水金土', '夏季': '火土木水金', '秋季': '金水土火木', '冬季': '水木金土火'}
    ok('biao p060 旺相休囚死 4×5＝当令者旺、所生者相、生我者休、克我者囚、我克者死', all(''.join(r[1:]) == exp[r[0]] for r in t['rows']))
    jq = '立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split()
    got = {}
    for p in ('p088', 'p089'):
        for r in find(tables, p, '节气')['rows']:
            for k in range(0, 12, 3): got[r[k]] = (int(r[k + 1].rstrip('°')), r[k + 2])
    bad = [n for i, n in enumerate(jq) if got.get(n) != ((315 + 15 * i) % 360, Z[(2 + i // 2) % 12])]
    ok('biao p088–p089 二十四节气 24 格黄经（立春 315° 起每气 15°）与月令（两气一月、寅起）＝推算', len(got) == 24 and not bad, f'不合 {bad}')
    t = find(tables, 'p095', '时辰')
    ok('biao p095 十二时辰起点 23、1、3…21 点', [int(re.match(r'(\d+)', r[1]).group(1)) for r in t['rows']] == [23] + list(range(1, 22, 2)))
    t = find(tables, 'p070', '甲乙')
    ny = json.load(open(os.path.join(DATA, 'B080-jichu.json'), encoding='utf-8'))['nayin']['table']
    bad = [c for r in t['rows'] for c in r if ny.get(c[:2]) != c.split()[1] or ny.get(c[2:4]) != c.split()[1]]
    ok('biao p070 纳音表 30 格＝B080-jichu.json nayin 60 柱', sum(len(r) for r in t['rows']) == 30 and not bad, f'不合 {bad}')
    t = find(tables, 'p068', '五行')
    ok('biao p068 干支配五行阴阳 10 列：阳干配阳支（子午寅申辰戌）', all((G.index(g) % 2 == 0) == (yy == '阳') for yy, g in zip(t['rows'][0][1:], t['rows'][1][1:])))
    ok(f'biao 共抽出 {len(tables)} 张表，每张有页码与表头、行数≥1', all(x['page'] and x['head'] and x['rows'] for x in tables))

def txt(tables):
    o = ['# B080《八字合婚》逐页稿全部表格（机读版 B080-biao.json）',
         '# AI 录入整理；创始人 2026-12-06 授权默认审定；本文件由 docs/sources/scripts/B080-八字合婚/build_biao.py 从同名 .json 生成，勿手改', '']
    for t in tables:
        o.append(f'## {t["id"]} {t["page"]}｜{t["caption"]}｜{t["kind"]}' + (f'（已收 {t["in_json"]}）' if t['in_json'] else ''))
        o.append('  ' + '｜'.join(t['head']))
        o += ['  ' + '｜'.join(r) for r in t['rows']]
        o.append('')
    return o

if __name__ == '__main__':
    tables = extract()
    d = {'source': 'B080《八字合婚》（善缘老人，2008）逐页稿 docs/knowledge/bazi/B080/逐页-*.md 中全部表格；逐页看图录入，本文件由 build_biao.py 原样抽出。AI 录入整理；创始人 2026-12-06 授权默认审定。',
         'count': len(tables), 'tables': tables}
    json.dump(d, open(os.path.join(DATA, 'B080-biao.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    open(os.path.join(DATA, 'B080-biao.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(txt(tables)).rstrip() + '\n')
    check(tables)
    n = sum(1 for _, c, _ in R if c)
    for name, c, det in R: print(('✓ ' if c else '✗ ') + name + (f'　{det}' if det else ''))
    print(f'表格 {len(tables)} 张（未进专题 json 的 {sum(1 for t in tables if not t["in_json"])} 张）；自检 {n}/{len(R)} 通过')
    sys.exit(0 if n == len(R) else 1)
