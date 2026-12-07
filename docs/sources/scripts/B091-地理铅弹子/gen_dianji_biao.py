"""Fill <!--GEN:*--> placeholders in docs/dianji/B091-表.md from the B091 data files."""
import json, re, sys

root = sys.argv[1]
data = root + '/docs/sources/data/'
target = root + '/docs/dianji/B091-表.md'
Z = json.load(open(data + 'B091-p196-p232-zaoming.json', encoding='utf-8'))
D = json.load(open(data + 'B091-diaogong-60.json', encoding='utf-8'))

MON = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
GONG = ['乾', '兑', '艮', '离', '坎', '坤', '震', '巽']


def clean(s):
    s = re.sub(r'[（(]按推算为([^）)]+)[）)]', r'（推算应为\1）', s)
    s = re.sub(r'[（(]?书页\s*\d+[^）)]*[）)]?', '', s)
    s = re.sub(r'\(([^)]*)\?\)', r'（\1，存疑）', s)
    s = s.replace('?', '（存疑）')
    return s.replace('|', '／').strip()


def diaogong():
    out = ['| 局 | 中宫干支 | 年月 | 飞布（乾 兑 艮 离 坎 坤 震 巽） | 中宫旁注 | 要点 |', '|---|---|---|---|---|---|']
    for g in D['diagrams']:
        fl = ' '.join(g['flight'][k] for k in GONG)
        out.append(f"| {g['seq']} | {g['center']} | {g['year_group']}年{MON[g['month']]} | {fl} | {clean(g.get('center_notes') or '—') or '—'} | {clean(g['text_summary'])} |")
    return '\n'.join(out)


def xigan():
    out = []
    for m in Z['xigan_24shan']['mountains']:
        out.append(f"### {m['shan']}山（纳甲在{m['gua']}）\n")
        out.append(clean(m['head']) + '\n')
        out.append('| 取法 | 干支 |\n|---|---|')
        for cat, items in m['categories'].items():
            out.append(f"| {cat} | {'、'.join(clean(i) for i in items)} |")
        out.append('')
    return '\n'.join(out).rstrip()


def riyuan():
    out = ['| 干支 | 干数＋支数 | 所成五行 | 断语要点 |', '|---|---|---|---|']
    for r in Z['riyuan_benyi']['table']:
        out.append(f"| {r['gz']} | {r['gan_num']}＋{r['zhi_num']}＝{r['sum']} | {r['hetu']} | {clean(r['gist'])} |")
    return '\n'.join(out)


def zibai():
    out = []
    cols = ['坎', '离', '震巽', '乾兑', '坤艮']
    for name, s in Z['zibai_siju']['stars'].items():
        out.append(f"### {name}司局\n")
        out.append('飞星：' + '，'.join(f"{k}{v}" for k, v in s['flight'].items()) + '。\n')
        zn = '；'.join(f"{k}{'、'.join(v)}" for k, v in s['zhinian'].items())
        out.append(f'值年：{zn}。\n')
        zy = '；'.join(f"{k}年{'、'.join(MON[m] for m in v)}" for k, v in s['zhiyue'].items())
        out.append(f'值月：{zy}。\n')
        qi = s['gong_qi_calc']
        out.append('| 飞到之星 | ' + ' | '.join(f"{c}（{qi[c]}）" for c in cols) + ' |')
        out.append('|---|' + '---|' * len(cols))
        for star, v in s['grid_book'].items():
            parts = v.split()
            if len(parts) == len(cols):
                out.append(f"| {star} | " + ' | '.join(parts) + ' |')
            else:
                out.append(f"| {star} | {clean(v)} |" + ' |' * (len(cols) - 1))
        out.append('\n要点：' + clean(s['text_summary']) + '。\n')
    return '\n'.join(out).rstrip()


text = open(target, encoding='utf-8').read()
for key, fn in [('diaogong', diaogong), ('xigan', xigan), ('riyuan', riyuan), ('zibai', zibai)]:
    ph = f'<!--GEN:{key}-->'
    assert ph in text, ph
    text = text.replace(ph, fn())
assert '<!--GEN' not in text
for bad in ['书页', 'AI', '审定', '规则集', '版本号', 'B0', '.json', '.md', 'PDF', 'p0', 'p1', '机读', '脚本']:
    hits = [l for l in text.splitlines() if bad in l]
    assert not hits, (bad, hits[:3])
open(target, 'w', encoding='utf-8', newline='\n').write(text)
print('ok', len(text))
