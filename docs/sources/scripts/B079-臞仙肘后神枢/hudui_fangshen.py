"""B079-fangshen.json 与 B085《选择》卷二所抄臞仙年方月方神煞、定时吉凶逐格互核（S5）。
python -X utf8 hudui_fangshen.py
B085：docs/sources/data/B085-dingshi.tsv、B085-nianfang.tsv、B085-yuefang.tsv、B085-jiugong-yueli.tsv（选择.pdf p036–p060）。
B085 是《古今图书集成》本臞仙的排印点校本，与 B079 明刻同源；两书同作的怪格说明是原书本来如此，不能互证对错。"""
import json, csv, pathlib, sys, collections
sys.stdout.reconfigure(encoding='utf-8')
D = pathlib.Path(__file__).resolve().parents[2] / 'data'
fs = json.loads((D / 'B079-fangshen.json').read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
HE = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸']
b = collections.defaultdict(dict)  # (名, 按) -> {键: 值}
for fn in ('B085-dingshi.tsv', 'B085-nianfang.tsv', 'B085-yuefang.tsv'):
    for r in list(csv.reader((D / fn).open(encoding='utf-8'), delimiter='\t'))[1:]:
        b[(r[1], r[3])][r[4]] = r[5]
jg = collections.defaultdict(dict)
for r in list(csv.reader((D / 'B085-jiugong-yueli.tsv').open(encoding='utf-8'), delimiter='\t'))[1:]:
    jg[r[1]][(r[2], r[3])] = r[4:16]
ALIAS = {'岁德': '岁干德', '生气华盖': '生气草盖', '巡山大耗': '巡山大耗山家困龙', '四大金星': '四大金星寒鸦暗曜',
         '巡山罗睺': '巡山罗忌', '阴中太岁': '阴中太岁阴中煞方', '天皇灸退煞': '天皇炙退煞', '长男煞': '宅男煞', '小口煞': '心口煞',
         '小耗': '小耗净栏煞', '大煞': '大杀', '破碎': '破碎金三煞', '飞天火星': '飞天炎星', '傍阴府太岁': '旁阴府太岁'}
SEC = {'日家黄黑道时_按日支': ('日支', Z), '按日干': ('日干', G), '年方吉神_按年干': ('年干', G), '年方吉神_按年支': ('年支', Z),
       '月方吉神_按月': ('月', M), '年方凶神_按年干五合': ('年干五合', HE), '年方凶神_按年干': ('年干', G),
       '年方凶神_按年支': ('年支', Z), '月方凶神_按月': ('月', M)}
def find(name, by):
    for n in (name, ALIAS.get(name, ''), name + '黄道', name + '黑道', name + '(年)', name + '(月)', name + '(方)',
              {'玄武': '元武黑道'}.get(name, ''), {'大耗月破': '大耗(月)', '月煞': '月煞月虚', '劫煞': '月三煞·劫煞位', '灾煞': '月三煞·灾煞位', '四耗': '四旺'}.get(name, '') if by == '月' else ''):
        if n and (n, by) in b: return n, b[(n, by)]
    return None, None
same = diff = 0; out = []; nomatch = []
for sec, (by, keys) in SEC.items():
    for name, vals in fs[sec].items():
        if name.startswith('_'): continue
        n85, t = find(name, by)
        if t is None: nomatch.append(f'{sec}/{name}'); continue
        for k, v in zip(keys, vals):
            w = t.get(k)
            if w is None: continue
            norm = lambda s: ''.join(sorted(str(s).replace('、', '').replace(' ', '')))
            if norm(v) == norm(w): same += 1
            else: diff += 1; out.append((sec, name, n85, k, v, w))
# 九宫飞宫与血刃按月
def cmp_rows(name79, rows79, name85, keyf):
    global same, diff
    for grp, vals in rows79.items():
        if grp.startswith('_'): continue
        w = jg[name85].get(keyf(grp))
        if w is None: nomatch.append(f'{name79}/{grp}'); continue
        for i, (x, y) in enumerate(zip(vals, w)):
            if x == y: same += 1
            else: diff += 1; out.append(('九宫', name79, name85, f'{grp} {M[i]}月', x, y))
for n in ('大月建', '小月建', '天官符', '霹雳火'):
    cmp_rows(n, fs['九宫飞宫_按月'][n], n, lambda g: (g, ''))
cmp_rows('飞天独火', fs['九宫飞宫_按月']['飞天独火'], '飞天独火(月)', lambda g: (g, ''))
cmp_rows('隐伏血刃(月)', fs['九宫飞宫_按月']['隐伏血刃'], '隐伏血刃(月)', lambda g: (g[:2] + '年', g[2:]))
cmp_rows('昇玄血刃(月)', fs['暴玄血刃_按月'], '升元血刃', lambda g: (g[:2] + '年', g[2:]))
print(f'逐格互核：相同 {same}，不同 {diff}；B085 无对应 {len(nomatch)} 项')
for o in out: print('  不同', *o, sep='\t')
print('  B085 无对应：', '、'.join(nomatch))
