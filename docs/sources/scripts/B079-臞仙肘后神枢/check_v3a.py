"""B079-fangshen.json 自检（S5）：格数、字合法、可推的格按推法比、周期表比周期、核定都有出处。
python3 -X utf8 -P -E check_v3a.py      与 B085 逐格互核另见 hudui_fangshen.py。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, pathlib, re, sys
sys.stdout.reconfigure(encoding='utf-8')
d = json.loads((pathlib.Path(__file__).resolve().parents[2] / 'data' / 'B079-fangshen.json').read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
OKCH = set(G + Z + '乾坤艮巽坎离震兑中空□东西南北门户井灶厨仓库庭磨碓堂后路水庙寺观、') | set('大内房室')
n = 0; bad = []
def ok(c, msg):
    global n; n += 1
    if not c: bad.append(msg)
L = {'按日干': 10, '年方吉神_按年干': 10, '年方凶神_按年干': 10, '年方凶神_按年干五合': 5,
     '日家黄黑道时_按日支': 12, '年方吉神_按年支': 12, '年方凶神_按年支': 12, '月方吉神_按月': 12, '月方凶神_按月': 12}
cells = 0
for sec, ln in L.items():
    for k, v in d[sec].items():
        if k.startswith('_') or not isinstance(v, list): continue
        ok(len(v) == ln, f'{sec}/{k} 格数 {len(v)}≠{ln}'); cells += len(v)
        for c in v:
            if sec.startswith('月方吉神') and k == '天道': continue
            ok(set(c) <= OKCH | {'|'}, f'{sec}/{k} 有非法字 {c}')
print(f'格数：{cells} 格，各表格数齐')
zi = lambda c: Z.index(c)
# 推法：年支类（以太岁为 0）
nz = d['年方凶神_按年支']
for name, off in {'太岁': 0, '大耗岁破': 6, '小耗': 5, '病符': -1, '死符': 5, '丧门': 2, '吊客': -2, '官符': 4, '白虎煞': 8,
                  '太阴': -2, '畜官': 4, '地轴': 7, '帝舍': 2, '帝车': 1, '帝辂': -1, '黄帝八座': 9, '宅母煞': 7,
                  '长男煞': 2, '中男煞': 8, '妇人煞': 1}.items():
    ok(all(zi(c) == (i + off) % 12 for i, c in enumerate(nz[name])), f'{name} 不合太岁加 {off}')
SANHE = ['申子辰', '巳酉丑', '寅午戌', '亥卯未']
grp = lambda i: next(g for g in SANHE if Z[i] in g)
for name, f in {'劫煞': lambda g: {'申子辰': '巳', '巳酉丑': '寅', '寅午戌': '亥', '亥卯未': '申'}[g],
                '灾煞': lambda g: {'申子辰': '午', '巳酉丑': '卯', '寅午戌': '子', '亥卯未': '酉'}[g],
                '岁煞': lambda g: {'申子辰': '未', '巳酉丑': '辰', '寅午戌': '丑', '亥卯未': '戌'}[g],
                '黄幡': lambda g: g[2], '大煞': lambda g: {'申子辰': '子', '巳酉丑': '酉', '寅午戌': '午', '亥卯未': '卯'}[g]}.items():
    ok(all(c == f(grp(i)) for i, c in enumerate(nz[name])), f'{name} 不合三合推法')
ok(all(zi(c) == (zi(h) + 6) % 12 for c, h in zip(nz['豹尾'], nz['黄幡'])), '豹尾≠黄幡冲')
ok(nz['岁刑'] == list('卯戌巳子辰申午丑寅酉未亥'), '岁刑不合三刑')
# 月类（正月＝寅）
ym = d['月方凶神_按月']
mz = lambda i, off: Z[(2 + i + off) % 12]
for name, off in {'月建': 0, '月破': 6, '大耗月破': 6, '小耗': 5, '官符': 4}.items():
    ok(all(c == mz(i, off) for i, c in enumerate(ym[name])), f'月 {name} 不合月建加 {off}')
ok(ym['月厌'] == list('戌酉申未午巳辰卯寅丑子亥'), '月厌')
ok(ym['天罡'] == list('巳子未寅酉辰亥午丑申卯戌') and ym['河魁'] == list('亥午丑申卯戌巳子未寅酉辰'), '天罡河魁')
ok(ym['月刑'] == list('巳子辰申午丑寅酉未亥卯戌'), '月刑（月建三刑）')
ok(all(zi(a) == (zi(b) + 6) % 12 for a, b in zip(ym['天罡'], ym['河魁'])), '罡魁相冲')
# 吉神：天德、月德及其合
TD = list('丁坤壬辛乾甲癸艮丙乙巽庚'); HE = dict(zip('甲乙丙丁戊己庚辛壬癸', '己庚辛壬癸甲乙丙丁戊'))
yj = d['月方吉神_按月']
ok(yj['天德'] == TD, '月天德')
ok(all((c == HE[t]) if t in HE else (t in '乾坤艮巽' or c in Z) for c, t in zip(yj['天德合'], TD)), '天德合＝天德干五合（卦位月取通行支）')
ok(all(c == HE[t] for c, t in zip(yj['月德合'], yj['月德'])), '月德合＝月德五合')
# 日家
rj = d['日家黄黑道时_按日支']
ok(all(zi(c) == (8 + 2 * (i % 6)) % 12 for i, c in enumerate(rj['青龙'])), '青龙黄道时')
NAMES = list(rj)
ok(all(zi(rj[n_][i]) == (zi(rj['青龙'][i]) + k) % 12 for k, n_ in enumerate(NAMES) for i in range(12)), '黄黑道十二神依次')
ok(d['按日干']['截路空亡'] == ['申酉', '午未', '辰巳', '寅卯', '子丑'] * 2, '截路空亡')
ok(d['按日干']['八禄'] == list('寅卯巳午巳午申酉亥子'), '八禄')
# 周期表
ng = d['年方凶神_按年干']
for k, v in ng.items():
    if isinstance(v, list): ok(v[:5] == v[5:] or k in ('隐伏血刃', '昇玄燥火', '破败五鬼', '浮天空亡'), f'{k} 不是五年一周')
ok(ng['破败五鬼'][8:] == ng['破败五鬼'][:2], '破败五鬼 八年一周')
ok(ng['浮天空亡'] == ['丙壬', '丁癸', '乙辛', '庚甲', '丁癸', '丙壬', '丁癸', '丙壬', '庚甲', '乙辛'], '浮天空亡（不成周期，B085 p042 同）')
H = d['_hedin']
ok(ng['隐伏血刃'][9] == '丑亥' and '丑卯' in H['年方凶神_按年干/隐伏血刃/癸'], '隐伏血刃癸年书刻丑亥、核定丑卯')
ok(ng['昇玄燥火'][1] == '甲艮' and '申艮' in H['年方凶神_按年干/昇玄燥火/乙'], '昇玄燥火乙年')
for k in ('山家火血', '铁扫帚', '千斤血刃', '暗刀煞', '五子打劫血刃'):
    per = {'山家火血': 4, '铁扫帚': 6, '千斤血刃': 5, '暗刀煞': 6, '五子打劫血刃': 6}[k]
    v = nz[k]; ok(all(v[i] == v[i % per] for i in range(12)), f'{k} {per} 年一周')
ok(nz['天火霹雳火'][1] == '巳' and '酉' in H['年方凶神_按年支/天火霹雳火/丑'], '天火霹雳火丑年')
ok(all(c == x for c, x in zip(nz['天火霹雳火'][2:], list('午卯子酉午卯子酉午卯'))), '天火霹雳火 子酉午卯 周期')
ok(ym['山家朱雀'] == ['离', '坤坎', '巽', '乾', '兑艮', '空', '离震', '坤坎', '巽', '乾', '兑艮', '空'], '山家朱雀＝歌诀')
ok(ym['流财星'][6:] == ['巳午未', '申酉戌', '酉戌亥', '丑寅', '寅卯', '辰巳'] and ym['流财星'][3:6] == ym['流财星'][9:], '流财星前后六月重出')
# 九宫类：每行都是 9 宫循环
CYC = '乾中巽震坤坎离艮兑'
for name, rows in d['九宫飞宫_按月'].items():
    for g, v in rows.items():
        if g.startswith('_') or not isinstance(v, list): continue
        st = [CYC.index(c) if c in CYC else None for c in v]
        step = {(st[i + 1] - st[i]) % 9 for i in range(11) if st[i] is not None and st[i + 1] is not None}
        if name == '隐伏血刃' and g == '丙辛逆': ok(step != {8} and step != {1}, '丙辛逆 书刻次序本就不齐（V3a-42）'); continue
        if name in ('小月建', '地官符', '天官符', '飞天独火', '大月建'): continue  # 「中兑乾」重出的十二位序，不是九宫等步
        ok(len(step) == 1, f'{name}/{g} 不是等步九宫 {step}')
print(f'推法与周期：{n} 项')
# 核定都有编号
for k, v in H.items(): ok(re.search(r'V3a-\d+', v), f'_hedin {k} 无编号')
ok(all('→ V3a-' in s for s in d['_doubtful']), '_doubtful 每条都有结论')
print(f'共核 {n} 项')
if bad: print('不合：', *bad, sep='\n  '); sys.exit(1)
print('自检通过')
