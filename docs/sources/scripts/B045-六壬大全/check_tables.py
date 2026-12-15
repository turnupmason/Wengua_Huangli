# B045 机读表自检（S5）：格数、干支合法、序号连续，并按本书起课法逐盘推算核对书中「止 N 日／N 课」之说，与本书他处及 B050 交叉。
# 用法：python3 -X utf8 -P -E check_tables.py <docs/sources/data 目录> <b045.txt>
import json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools'))
from sc import sanchuan, JI, Z, G
data, src = sys.argv[1:3]
P = {int(l.split('\t', 1)[0]): l.rstrip('\n').split('\t', 1)[1] for l in open(src, encoding='utf-8')}
J = lambda n: json.load(open(os.path.join(data, n), encoding='utf-8'))
J60 = [G[i % 10] + Z[i % 12] for i in range(60)]
err, ok, info = [], [], []
def chk(cond, msg): (ok if cond else err).append(msg)
legal = lambda gz: len(gz) == 2 and gz in J60
GUA = set('乾 坤 屯 蒙 需 讼 师 比 小畜 履 泰 否 同人 大有 谦 豫 随 蛊 临 观 噬嗑 贲 剥 复 无妄 大畜 颐 大过 坎 离 咸 恒 遯 大壮 晋 明夷 家人 睽 蹇 解 损 益 夬 姤 萃 升 困 井 革 鼎 震 艮 渐 归妹 丰 旅 巽 兑 涣 节 中孚 小过 既济 未济'.split())

# 1 课目
km = J('B045-kemu.json')
chk([k['序'] for k in km['课目']] == list(range(1, 66)), '课目序 1–65 连续')
chk(all(not k['卦'] or k['卦'] in GUA for k in km['课目']), '课目卦名皆在六十四卦内')
gs = [k['卦'] for k in km['课目'] if k['卦']]
info.append(f'课目：刻本有卦 {len(gs)} 课、无卦 {65 - len(gs)} 课；重出卦 {sorted({g for g in gs if gs.count(g) > 1})}；刻本与底本卦配不同 {len(km["刻本与底本卦配不同"])} 处')

# 2 毕法
bf = J('B045-bifa.json')['法']
chk([b['法'] for b in bf] == list(range(1, 101)), '毕法法号 1–100 各一次')
chk(all('正文段' in b for b in bf), '毕法 100 法皆有正文起段')
chk([b['正文段'] for b in bf] == sorted(b['正文段'] for b in bf), '毕法正文起段随法号递增')
mis = [f'{b["法"]}:{b["赋句"]}/{b["正文标题"]}' for b in bf if b['赋句'] != b['正文标题']]
info.append(f'毕法：赋句与正文标题字面不同 {len(mis)} 法（异文，存疑表另有结论者如 37、43）：' + '；'.join(mis))

# 3 起例
q = J('B045-qili.json')
chk(q['十干寄宫']['表'] == JI, '十干寄宫（段3）与起课引擎寄宫表一致')
gui = q['昼夜贵人']['表']
chk(len(gui) == 10 and all(gui[g]['昼'] != gui[g]['夜'] for g in gui), '昼夜贵人十干齐全且昼夜不同支')
chk(not ({gui[g]['昼'] for g in gui} | {gui[g]['夜'] for g in gui}) & {'辰', '戌'}, '贵人不临辰戌（段694）')
xt = q['先天贵神图']['图上各支旁注干']
chk(not xt['辰'] and not xt['戌'], '先天贵神图辰戌不坐')
cnt = {g: sum(g in v.split() for v in xt.values()) for g in G}
info.append('先天贵神图各干出现次数：' + ' '.join(f'{g}{c}' for g, c in cnt.items()) + '（乙只见一次，见存疑 Y051）')
for x in q['旬表']['表']:
    i = J60.index(x['旬首']); zs = {d[1] for d in J60[i:i + 10]}
    chk(set(x['空亡']) == set(Z) - zs and len(x['空亡']) == 2, f'{x["旬首"]}旬空亡推算一致')
# 补论 段686：干寄宫与日支相害者止五日
HAI = {frozenset(p) for p in ('子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌')}
calc = [d for d in J60 if frozenset((JI[d[0]], d[1])) in HAI]
bl = {b['段']: b for b in q['补论']}
chk(sorted(calc) == sorted(bl[686]['日']), f'补论段686「干支相害止五日」推算得 {"、".join(calc)}')
# 补论 段692：昴星止十六课；段21：返吟无克六日
mao = [(d, o) for d in J60 for o in range(12) if sanchuan(d, o)[1] == '昴星']
chk(len(mao) == 16, f'补论段692「昴星止十六课」：逐盘推算 720 盘得昴星 {len(mao)} 课')
fy = sorted(d for d in J60 if sanchuan(d, 6)[1] == '返吟无克')
chk(fy == sorted(['丁丑', '丁未', '己丑', '己未', '辛丑', '辛未']), f'返吟无克六日（段21、刻本「井栏丑未丁巳辛」）推算得 {"、".join(fy)}')
chk(all(legal(d) for b in q['补论'] for d in b['日']), '补论所列日皆为合法干支')
info.append('补论段687–689、693 依课式（上神作合、三六合、源消根断、丧吊）而定，引擎未含天将与神煞，未逐盘推算')

# 4 出军忌日
cj = J('B045-chujun.json')['日']
for k, v in cj.items():
    if '正月至十二月' in v: chk(len(v['正月至十二月']) == 12 and all(z in Z for z in v['正月至十二月']), f'{k} 十二格皆为地支')
    for key in ('逐月', '按季', '日', '亦凶'):
        if key in v:
            vals = [d for x in (v[key].values() if isinstance(v[key], dict) else [v[key]]) for d in x]
            chk(all(legal(d) for d in vals), f'{k}「{key}」{len(vals)} 个干支皆合法')
for k in ('五不归', '八绝'):
    dup = {m: [d for d in set(L) if L.count(d) > 1] for m, L in cj[k]['逐月'].items() if len(set(L)) < len(L)}
    chk(len(cj[k]['逐月']) == 12, f'{k} 十二个月齐全')
    if dup: info.append(f'{k} 原文同月重出：{dup}（照录）')
ss = J('B045-shensha.json')
for k, sk in (('受死', '受死'), ('往亡', '往亡'), ('飞廉大煞', '飞廉')):
    chk(cj[k]['正月至十二月'] == ss['择日交叉'][sk]['正月至十二月'], f'卷五{k}与卷一神煞表（{sk}）一致')
chk(cj['月厌']['正月至十二月'] == ss['仅见于逐月表的名目']['月厌'], '卷五月厌（正戌逆行）与卷一逐月神煞大表一致')
chk(cj['天罡']['正月至十二月'] == [Z[(Z.index('巳') + i) % 12] for i in range(12)], '天罡正巳顺行（段1833）')
# 十恶大败：本书说「十日内禄神空亡」——逐日推算日禄是否落本旬空亡
LU = dict(zip(G, '寅卯巳午巳午申酉亥子'))
kong = lambda d: (lambda i: {z for z in Z} - {x[1] for x in J60[i:i + 10]})(J60.index(d) // 10 * 10)
calc = [d for d in J60 if LU[d[0]] in kong(d)]
chk(sorted(calc) == sorted(cj['十恶大败']['日']), f'十恶大败「禄神空亡」推算 60 日得 {len(calc)} 日：{"、".join(calc)}')
# 与 B050《剋择讲义》下册第七期共有之表交叉
b50 = J('B050-q7-jili.json')['_std']
chk(cj['受死']['正月至十二月'] == b50['受死'], '受死与 B050 第七期标准表一致')
# 5 知识稿表汇编：每行格数＝表头格数
bad = [f'{t["文件"].split("/")[-1]}·{t["节"][:12]}·第{i + 1}行' for t in J('B045-biao.json')['表'] for i, r in enumerate(t['行']) if len(r) != len(t['表头'])]
chk(not bad, f'知识稿表每行格数与表头相同（不符 {len(bad)} 行：{"；".join(bad[:8])}）')
# 6 神煞表
mm = ss['月神煞']
arr = [v['正月至十二月'] for v in mm.values() if v.get('正月至十二月')]
chk(all(len(a) == 12 for a in arr), f'月神煞 {len(arr)} 条按月展开者皆十二格（另 {len(mm) - len(arr)} 条为文字排法，未展开）')
# 7 卷之一總鈐（刻本 p13–p17 逐格）
zq = J('B045-zongqian.json'); cs = zq['格']
chk(len(cs) == 720 and len({(c['日'], c['干上神']) for c in cs}) == 720 and {c['日'] for c in cs} == set(J60), '總鈐 720 格：六十日各干上十二神，不重不漏')
chk(all(c['干上神'] == Z[(Z.index(JI[c['日'][0]]) + c['天盘进位']) % 12] for c in cs), '總鈐干上神＝寄宫天盘进位所得')
up = lambda x, o: Z[(Z.index(x) + o) % 12]
seq = lambda s, o: len(s) == 3 and s[1] == up(s[0], o) and s[2] == up(s[1], o)
FREE = ('伏吟', '自任', '自信', '昴星', '别责', '无依')  # 这些取法中末不按天盘逐位
bad = [f'{c["日"]}干上{c["干上神"]}' for c in cs if not seq(c['推算'], c['天盘进位']) and not any(k in c['取法'] for k in FREE) and c['取法'] != '八专']
chk(not bad, f'推算三传除伏吟、昴星、别责、八专、井栏外皆逐位相连（不合 {bad}）')
rule = {'合': lambda c: c['印本'] == c['推算'], '标签误': lambda c: c['印本'] == c['推算'],
        '并存': lambda c: c['印本'] == c.get('B044见机察微'),
        '中末倒': lambda c: c['印本'] == c['推算'][0] + c['推算'][2] + c['推算'][1],
        '脱字': lambda c: len(c['印本']) == 2 and c['推算'].startswith(c['印本']),
        '误字': lambda c: len(c['印本']) == 3 and sum(a != b for a, b in zip(c['印本'], c['推算'])) == 1,
        '异': lambda c: len(c['印本']) == 3 and c['印本'] not in (c['推算'], c.get('B044见机察微')),
        '缺': lambda c: c['印本'] == '', '墨钉': lambda c: '□' in c['印本'], '不清': lambda c: '□' in c['印本']}
badk = [f'{c["日"]}干上{c["干上神"]}·{c["类"]}' for c in cs if c['类'] not in rule or not rule[c['类']](c)]
chk(not badk, f'印本与推算的关系与所标之类相符（不符 {badk}）')
chk(all(c.get('结论') for c in cs if c['类'] != '合'), '印本与推算不同的格皆有结论')
chk(sorted(zq['需补扫']) == sorted(f'{c["刻本"]} 干上{c["干上神"]}组 {c["日"]}' for c in cs if c['类'] == '不清'), '需补扫清单与「不清」格一致')
info.append('總鈐逐格：' + '　'.join(f'{k} {v}' for k, v in zq['统计'].items()) + f'；需补扫 {len(zq["需补扫"])} 格：' + '；'.join(zq['需补扫']))
print('通过', len(ok)); [print('  ✓', m) for m in ok]
print('说明'); [print('  ·', m) for m in info]
print('错误', len(err)); [print('  ✗', m) for m in err]
sys.exit(1 if err else 0)
