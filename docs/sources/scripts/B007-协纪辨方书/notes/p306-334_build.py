# Build p306-334.json and check it. Run: PYTHONIOENCODING=utf-8 python -W ignore p306-334_build.py
# Method: every diagram/table cell in pp.306-334 was read from zoomed scans and compared with the rule the book states.
# Where they agree, the cell is generated from the rule; where they disagree, the PRINTED reading is stored (PRINTED_OVERRIDES)
# and the check reports it. Nothing printed is "fixed".
import json, os
G = '甲乙丙丁戊己庚辛壬癸'; Z = '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
NUM = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离'}
INV = {v: k for k, v in NUM.items()}
SHAN = {'坎': '壬坎癸', '艮': '丑艮寅', '震': '甲震乙', '巽': '辰巽巳', '离': '丙离丁', '坤': '未坤申', '兑': '庚兑辛', '乾': '戌乾亥', '中': '中'}
FLY = '中乾兑艮离坎坤震巽'  # 顺飞九宫 order from 中宫
MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
out = {'_source': '刘道超译注《协纪辨方书》上册 卷八 义例六（续）, PDF pp.306-334 = 书页 284-312',
       '_palace_key': {'宫名→三山(图中写法)': SHAN, '洛书数': {str(k): v for k, v in NUM.items()}},
       '_order_note': '月序数组均为 正月..十二月 共12项'}

# ---- 走马六壬 (p306, 通书) ----
JIANG = ['天罡', '太乙', '胜光', '小吉', '传送', '从魁', '河魁', '登明', '神后', '大吉', '功曹', '太冲']
out['走马六壬'] = {
    'page': 306, 'source': '通书',
    '子年配支(天罡加辰顺行)': {j: Z[(4 + i) % 12] for i, j in enumerate(JIANG)},
    '吉将': ['神后', '胜光', '功曹', '传送', '天罡', '河魁'],
    '起例': '子年天罡加辰，每年退行一位（按语）',
    '推得_各年六吉将所在(derived)': {y: [Z[(Z.index(out_s) - k) % 12] for out_s in '子寅辰午申戌']
                               for k, y in enumerate(Z)}}

# ---- 四利三元 (p306-307) ----
SHEN = ['太岁', '太阳', '丧门', '太阴', '官符', '死符', '岁破', '龙德', '白虎', '福德', '吊客', '病符']
out['四利三元'] = {'page': [306, 307], 'source': '选择宗镜（李淳风四利三元）；图以子年起例',
                   '吉': ['太阳', '太阴', '龙德', '福德'],
                   'cols_年支': list(Z),
                   'rows': {s: [Z[(Z.index(y) + i) % 12] for y in Z] for i, s in enumerate(SHEN)},
                   'note': '图只画子年；其余年按“从太岁起例”顺推(derived)'}

# ---- 盖山黄道 (p307 图, p308 文) ----
LINES = {'乾': (1, 1, 1), '兑': (1, 1, 0), '离': (1, 0, 1), '震': (1, 0, 0), '巽': (0, 1, 1), '坎': (0, 1, 0), '艮': (0, 0, 1), '坤': (0, 0, 0)}  # 初,二,三爻
BYL = {v: k for k, v in LINES.items()}
NAJIA = {'震': '庚亥未', '兑': '丁巳丑', '坎': '癸申辰', '离': '壬寅戌', '乾': '甲', '坤': '乙', '艮': '丙', '巽': '辛'}
ZGUA = {'子': '坎', '丑': '艮', '寅': '艮', '卯': '震', '辰': '巽', '巳': '巽', '午': '离', '未': '坤', '申': '坤', '酉': '兑', '戌': '乾', '亥': '乾'}
STEPS = [2, 1, 0, 1, 2, 1, 0, 1]  # 小游年: 上,中,下,中,上,中,下,中 爻变
STARS = ['贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '破军', '辅弼']
def youxian(ben):
    l = list(LINES[ben]); r = {}
    for s, st in zip(STARS, STEPS):
        l[st] ^= 1; r[s] = BYL[tuple(l)]
    return r
gs = {}
for y in Z:
    ben = ZGUA[Z[(Z.index(y) + 6) % 12]]
    yy = youxian(ben)
    gs[y] = {'本宫(对宫卦)': ben, **{s: yy[s] + NAJIA[yy[s]] for s in ['贪狼', '巨门', '文曲', '武曲']}}
out['盖山黄道'] = {'page': [307, 308], 'rows_年支': gs,
                   '别名': {'贪狼': '黄罗', '巨门': '天皇', '文曲': '紫檀', '武曲': '地皇'},
                   'note': '图每格按 贪/巨/文/武 列出卦与九曜纳甲三合；12格逐格与小游年变卦推算核对一致'}

# ---- 三元九星 (p308-311) ----
out['九宫地盘'] = {'page': [308, 309], '宫→星→门': {'坎': ['一白', '休门'], '坤': ['二黑', '死门'], '震': ['三碧', '伤门'], '巽': ['四绿', '杜门'],
                   '中': ['五黄', '中宫'], '乾': ['六白', '开门'], '兑': ['七赤', '惊门'], '艮': ['八白', '生门'], '离': ['九紫', '景门']},
                   '用为天盘(顺飞次序)': ['中5', '乾6', '兑7', '艮8', '离9', '坎1', '坤2', '震3', '巽4']}
STAR = {1: '一白', 2: '二黑', 3: '三碧', 4: '四绿', 5: '五黄', 6: '六白', 7: '七赤', 8: '八白', 9: '九紫'}
rows = []
for r in range(9):
    yrs = [GZ[i] for i in range(r, 60, 9)]
    rows.append({'上元': STAR[(1 - r - 1) % 9 + 1], '中元': STAR[(4 - r - 1) % 9 + 1], '下元': STAR[(7 - r - 1) % 9 + 1], '年': yrs})
out['三元年九星入中宫'] = {'page': [309, 310], '纪元': '康熙二十三年甲子为上元', 'rows': rows,
                          '例_康熙二十三年甲子': {'中': '一白', '乾': '二黑', '兑': '三碧', '艮': '四绿', '离': '五黄', '坎': '六白', '坤': '七赤', '震': '八白', '巽': '九紫'}}
mon = {'子午卯酉年': [STAR[(8 - m - 1) % 9 + 1] for m in range(12)],
       '辰戌丑未年': [STAR[(5 - m - 1) % 9 + 1] for m in range(12)],
       '寅申巳亥年': [STAR[(2 - m - 1) % 9 + 1] for m in range(12)]}
mon_printed = {k: list(v) for k, v in mon.items()}
mon_printed['辰戌丑未年'][3] = '三黑'  # printed; rule 二黑
out['三元月九星入中宫'] = {'page': [310, 311], 'cols': MONTHS, 'rows_printed': mon_printed, 'rows_rule': mon,
                          'printed_label_errors': ['辰戌丑未年 列 “六月” 印作 “立月”']}

# ---- 八节三奇 (p313-316) ----
JIE = [('冬至', 1, 1, 313), ('立春', 8, 1, 313), ('春分', 3, 1, 314), ('立夏', 4, 1, 314),
       ('夏至', 9, -1, 315), ('立秋', 2, -1, 315), ('秋分', 7, -1, 316), ('立冬', 6, -1, 316)]
HU = {'甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲'}
PRINTED_OVERRIDES = {('冬至', '巽4', '癸卯', '丙'): '兑', ('冬至', '兑7', '乙卯', '丙'): '兑',
                     ('立春', '巽4', '癸亥', '丁'): '艮', ('立春', '艮8', '庚子', '丁'): '坎',
                     ('立冬', '巽4', '壬寅', '丁'): '辰', ('立冬', '离9', '丁酉', '丁'): '癸',
                     ('立冬', '震3', '乙酉', '丙'): '离'}
qi_rule, qi_print = {}, {}
for jie, s, d, pg in JIE:
    blocks = {}
    for n in range(60):
        pos = (s - 1 + d * n) % 9 + 1
        y = HU[GZ[n][0]]
        q = {c: NUM[(pos - 1 + d * ((G.index(c) - G.index(y)) % 10)) % 9 + 1] for c in '乙丙丁'}
        blocks.setdefault(pos, []).append((n, GZ[n], q))
    qi_rule[jie] = {}; qi_print[jie] = {'page': pg, '遁': '阳遁顺飞' if d == 1 else '阴遁逆飞', '起甲子宫': NUM[s] + str(s)}
    for pos in [4, 9, 2, 3, 5, 7, 8, 1, 6]:
        b = sorted(blocks[pos], reverse=True)  # printed left->right = 甲子序 descending
        key = NUM[pos] + str(pos)
        rule = {'年': [x[1] for x in b], **{c: [x[2][c] for x in b] for c in '乙丙丁'}}
        pr = {k: list(v) for k, v in rule.items()}
        for (j, k, yr, c), v in PRINTED_OVERRIDES.items():
            if j == jie and k == key:
                pr[c][pr['年'].index(yr)] = v
        qi_rule[jie][key] = rule; qi_print[jie][key] = pr
out['八节三奇'] = {'page': [313, 316], 'how_to_read': '太岁泊宫(块名)→该块所列各年；乙丙丁行给出该年三奇所在宫',
                   'printed': qi_print, 'rule_computed': qi_rule}

# ---- 巡山罗睺 (p318) ----
out['巡山罗睺'] = {'page': 318,
                   '起例(图同,书从此)': dict(zip(Z, ['癸', '艮', '甲', '乙', '巽', '丙', '丁', '坤', '庚', '辛', '乾', '壬'])),
                   '通书注(书斥为传写之误)': {'申': '辛', '子': '乙', '辰': '巽', '寅': '艮', '午': '丁', '戌': '癸', '巳': '丙', '酉': '乾', '丑': '壬', '亥': '庚', '卯': '甲', '未': '坤'}}
# ---- 坐煞向煞 (p319) ----
out['坐煞向煞'] = {'page': 319, 'rows_三合年': {
    '申子辰': {'伏兵': '丙', '大祸': '丁', '坐煞(坐此)': '丙丁', '向煞(坐此)': '壬癸'},
    '寅午戌': {'伏兵': '壬', '大祸': '癸', '坐煞(坐此)': '壬癸', '向煞(坐此)': '丙丁'},
    '巳酉丑': {'伏兵': '甲', '大祸': '乙', '坐煞(坐此)': '甲乙', '向煞(坐此)': '庚辛'},
    '亥卯未': {'伏兵': '庚', '大祸': '辛', '坐煞(坐此)': '庚辛', '向煞(坐此)': '甲乙'}},
    'note': '伏兵大祸只文举申子辰、寅午戌；巳酉丑、亥卯未据图与“绝胎/胎养之间”推得'}
# ---- 灸退 / 独火 / 浮天空亡 / 天官符 ----
out['灸退'] = {'page': 320, 'rows_年支': {y: {'申子辰': '卯', '巳酉丑': '子', '寅午戌': '酉', '亥卯未': '午'}[g] for g in ['申子辰', '巳酉丑', '寅午戌', '亥卯未'] for y in g}}
out['独火'] = {'page': 321, 'rows_年支': {y: youxian(ZGUA[Z[(Z.index(y) + 6) % 12]])['廉贞'] for y in Z},
               'note': '=盖山黄道之廉贞，止用本卦，不用纳甲三合'}
out['浮天空亡'] = {'page': [321, 322],
                   '起例(图同)': dict(zip(G, ['离壬', '坎癸', '巽辛', '震庚', '坤乙', '乾甲', '兑丁', '艮丙', '乾甲', '坤乙'])),
                   '通书': {'甲': '壬', '己': '壬', '乙': '癸', '戊': '癸', '丙': '辛', '丁': '庚', '庚': '丁', '辛': '丙', '壬': '甲', '癸': '乙'},
                   '选择宗镜': {'甲': '丙壬', '己': '丙壬', '辛': '丙壬', '乙': '丁癸', '庚': '丁癸', '戊': '丁癸', '丙': '乙辛', '癸': '乙辛', '丁': '庚甲', '壬': '庚甲'}}
out['阴府太岁'] = {'page': [322, 324],
    '通书年神立成': {'甲己': '艮巽', '乙庚': '兑乾', '丙辛': '坎坤', '丁壬': '离', '戊癸': '震'},
    '起例_正阴府(图同)': {'甲己': '艮巽', '乙庚': '兑乾', '丙辛': '坎坤', '丁壬': '乾离', '戊癸': '坤震'},
    '起例_傍阴府(图外圈同)': {'甲己': '丙辛', '乙庚': '丁壬', '丙辛': '戊癸', '丁壬': '甲己', '戊癸': '乙庚'},
    '起例_阴府三合': {'乙庚': '己丑[印作“己”，疑“巳”]', '丙辛': '申辰', '丁壬': '寅戌', '戊癸': '亥未'},
    '通书_年月日时克山(印本原样)': ['甲己年月日时属土，克乾甲兑丁己丑山', '丙辛年月日时属水，克艮丙巽辛山',
                                 '乙庚年月日时属金，克乾甲兑丁己丑山', '丙辛年月日时属小[水]，克坎癸坤乙申辰山',
                                 '丁壬年月日时属木，克离壬寅戌山', '戊癸年月日时属火，克震庚亥未山'],
    '图_内圈干→中圈卦→外圈纳干': {g: v for g, v in [('甲', '巽艮/辛丙'), ('己', '艮巽/丙辛'), ('乙', '乾兑/壬丁'), ('庚', '兑乾/丁壬'),
                                    ('丙', '坤坎/癸戊'), ('辛', '坎坤/戊癸'), ('丁', '离乾/己甲'), ('壬', '离乾/己甲'), ('戊', '坤震/乙庚'), ('癸', '震坤/庚乙')]},
    '书定': '台官用卦不用干，姑存其旧（正阴府卦）；用干不取'}
out['天官符'] = {'page': [324, 325], 'rows_年支': {y: {'申子辰': '亥', '巳酉丑': '申', '寅午戌': '巳', '亥卯未': '寅'}[g] for g in ['申子辰', '巳酉丑', '寅午戌', '亥卯未'] for y in g}}

# ---- 月家飞宫 ----
def fly(target):
    return [FLY[((Z.index(target) - (2 + m)) % 12) % 9] for m in range(12)]
out['飞天官符'] = {'page': 325, 'cols': MONTHS, 'rows': {g: fly(t) for g, t in [('申子辰', '亥'), ('巳酉丑', '申'), ('寅午戌', '巳'), ('亥卯未', '寅')]}}
out['飞地官符'] = {'page': [326, 328], 'cols': MONTHS, 'rows_年支': {y: fly(Z[(Z.index(y) + 4) % 12]) for y in Z}, '地官符': '岁前五位'}
out['飞大煞'] = {'page': [328, 329], '旧名': '打头火', 'cols': MONTHS, 'rows': {g: fly(t) for g, t in [('申子辰', '子'), ('巳酉丑', '酉'), ('寅午戌', '午'), ('亥卯未', '卯')]}}
xr = {'阳年(子寅辰午申戌)': [NUM[(5 + m - 1) % 9 + 1] for m in range(12)], '阴年(丑卯巳未酉亥)': [NUM[(9 + m - 1) % 9 + 1] for m in range(12)]}
xp = {k: list(v) for k, v in xr.items()}; xp['阳年(子寅辰午申戌)'][3] = '震'  # printed 甲震乙; rule 艮
out['小月建'] = {'page': 329, 'cols': MONTHS, 'rows_printed': xp, 'rows_rule': xr}
out['大月建'] = {'page': [330, 331], 'cols': MONTHS,
                 '书定(依元经改正, 图同)': {k: [NUM[(s - m - 1) % 9 + 1] for m in range(12)] for k, s in [('子午卯酉', 8), ('辰戌丑未', 5), ('寅申巳亥', 2)]},
                 '选择宗镜(书斥其误)': {'甲丁庚癸年正月': '艮八', '乙戊辛年正月': '中五', '丙己壬年正月': '坤二', '行': '逆行九宫'}}
dd = {}
for k, s in {'甲己': '丙', '乙庚': '戊', '丙辛': '庚', '丁壬': '壬', '戊癸': '甲'}.items():
    row = []
    for m in range(12):
        g = (G.index(s) + m) % 10
        p = [FLY[((G.index(c) - g) % 10) % 9] for c in '丙丁']
        row.append({'丙': p[0], '丁': p[1]})
    dd[k] = row
out['丙丁独火'] = {'page': 332, 'cols': MONTHS, 'rows_年干': dd, 'note': '图题“甲巳年”印作巳，即甲己年；图每格只列两卦，不分丙丁'}
LS = {'子': 1, '丑': 8, '寅': 8, '卯': 3, '辰': 4, '巳': 4, '午': 9, '未': 2, '申': 2, '酉': 7, '戌': 6, '亥': 6}
out['月游火'] = {'page': [333, 334], 'cols': MONTHS,
                 'rows_年支': {y: [NUM[(LS[Z[(Z.index(y) + 1) % 12]] + m - 1) % 9 + 1] for m in range(12)] for y in Z},
                 '图分组': ['子丑', '寅', '卯辰', '巳', '午未', '申', '酉戌', '亥']}

# ---------------- checks ----------------
probs = []
def need12(name, d):
    for k, v in d.items(): assert len(v) == 12, (name, k, len(v))
for n in ['飞天官符', '飞大煞']: need12(n, out[n]['rows'])
need12('飞地官符', out['飞地官符']['rows_年支']); need12('月游火', out['月游火']['rows_年支'])
need12('小月建', out['小月建']['rows_printed']); need12('大月建', out['大月建']['书定(依元经改正, 图同)'])
need12('月九星', out['三元月九星入中宫']['rows_printed']); need12('丙丁独火', out['丙丁独火']['rows_年干'])
for s, v in out['四利三元']['rows'].items(): assert len(v) == 12
# 年九星: each row 7 or 6 years, total 60, step 9 in cycle
assert sum(len(r['年']) for r in rows) == 60
for r in rows:
    idx = [GZ.index(x) for x in r['年']]; assert all(b - a == 9 for a, b in zip(idx, idx[1:]))
# 月九星 逆行 cycle
for k, v in out['三元月九星入中宫']['rows_printed'].items():
    for m in range(11):
        a, b = v[m], v[m + 1]
        if a not in STAR.values() or b not in STAR.values() or (list(STAR.values()).index(a) - list(STAR.values()).index(b)) % 9 != 1:
            probs.append(f'月九星 {k} {MONTHS[m]}→{MONTHS[m+1]}: {a}→{b} 不合逆行一位')
# 八节三奇 printed vs rule
for jie in qi_print:
    for key, blk in qi_print[jie].items():
        if not isinstance(blk, dict) or '年' not in blk: continue
        n = len(blk['年']); assert all(len(blk[c]) == n for c in '乙丙丁')
        for c in '乙丙丁':
            for i in range(n):
                if blk[c][i] != qi_rule[jie][key][c][i]:
                    probs.append(f'八节三奇 {jie} {key} {blk["年"][i]} {c}: 印{blk[c][i]} / 推{qi_rule[jie][key][c][i]}')
for m in range(12):
    a, b = xp['阳年(子寅辰午申戌)'][m], xr['阳年(子寅辰午申戌)'][m]
    if a != b: probs.append(f'小月建 阳年 {MONTHS[m]}月: 图{a} / 推{b}')
# worked examples in text
assert out['飞天官符']['rows']['申子辰'][0] == '中' and out['飞天官符']['rows']['申子辰'][2] == '震'
assert out['飞地官符']['rows_年支']['子'][0] == '兑' and out['飞地官符']['rows_年支']['子'][1] == '乾'
assert out['丙丁独火']['rows_年干']['甲己'][0] == {'丙': '中', '丁': '乾'} and out['丙丁独火']['rows_年干']['甲己'][1] == {'丙': '中', '丁': '中'}
assert out['月游火']['rows_年支']['子'][:3] == ['艮', '离', '坎'] and out['月游火']['rows_年支']['寅'][:3] == ['震', '巽', '中']
assert out['小月建']['rows_rule']['阴年(丑卯巳未酉亥)'][:3] == ['离', '坎', '坤']
assert qi_rule['冬至']['震3']['年'].count('庚申') == 1 and qi_rule['冬至']['震3']['乙'][qi_rule['冬至']['震3']['年'].index('庚申')] == '坎'
assert gs['子']['贪狼'] == '震庚亥未' and gs['子']['巨门'] == '兑丁巳丑' and gs['子']['文曲'] == '坤乙' and gs['子']['武曲'] == '巽辛'
assert out['独火']['rows_年支']['子'] == '艮' and out['独火']['rows_年支']['丑'] == '震'
out['_check_discrepancies'] = probs
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'p306-334.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('OK; discrepancies (printed vs rule):'); [print(' ', p) for p in probs]
