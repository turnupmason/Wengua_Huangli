"""B089《造命宗镜集》疑误核定的复算脚本（只读；结论见 docs/sources/books/B089/yiwu.md）。

用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B089-造命宗镜集/yiwu_check.py [paras.tsv]
  paras.tsv 由 extract.py 从 docx 抽出（不进 Git）；不给时跳过要读原文段的几项。
每项用 assert 自检推法，再打印「原书 → 推算／他书」；全部通过末行打印「yiwu_check ok」。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
load = lambda n: json.load(open(D / n, encoding='utf-8'))
paras = {}
if len(sys.argv) > 1:
    for ln in open(sys.argv[1], encoding='utf-8'):
        a = ln.rstrip('\n').split('\t', 2)
        paras[int(a[0])] = a[2]

# 纳音（六十甲子两两一组）
NAYIN = '金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水金'
nayin = lambda gz: NAYIN[JZ.index(gz) // 2]
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
def rel(me, other):  # other 对 me 的关系
    return '同' if me == other else '生我' if SHENG[other] == me else '我生' if SHENG[me] == other else '克我' if KE[other] == me else '我克'
# 五虎遁：年（日）干 → 某支之干
HU = {'甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲'}
def hudun(gan, zhi):
    g0 = GAN.index(HU[gan]); k = (ZHI.index(zhi) - 2) % 12
    return GAN[(g0 + k) % 10] + zhi
LU = dict(zip(GAN, '寅卯巳午巳午申酉亥子'))
MA = {z: m for g, m in (('申子辰', '寅'), ('亥卯未', '巳'), ('寅午戌', '申'), ('巳酉丑', '亥')) for z in g}
GUI = {'甲': '丑未', '戊': '丑未', '庚': '丑未', '乙': '子申', '己': '子申', '丙': '亥酉', '丁': '亥酉', '壬': '巳卯', '癸': '巳卯', '辛': '午寅'}
# 九宫顺飞：中→乾→兑→艮→离→坎→坤→震→巽
FEI = '中乾兑艮离坎坤震巽'
def fei(center, gz):
    return FEI[((JZ.index(gz) - JZ.index(center)) % 60) % 9]  # 自月建顺数六十甲子

out = []
def say(*a):
    out.append(' '.join(str(x) for x in a))

# 1. 月卦得令（¶2123–2125）
fj = load('B089-卷四-玄应分金120.json')['分金']
MON = ['十一', '十二', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十']
def deling(shi, yy):
    start = 0 if yy == '阳' else 6
    return MON[(start + shi - 1) % 12]
bad = []
for e in fj:
    t = deling(e['后天世爻'], e['世爻阴阳'])
    assert t == e['推算卦得令月'], e['分金']
    if e['分金'] in ('戊辰', '庚午', '己卯', '辛巳', '丁亥', '辛卯', '庚子'):
        prev = MON[(MON.index(t) - 1) % 12]
        bad.append(f"{e['分金']} {e['后天卦']}{e['世爻阴阳']}{e['后天世爻']}世：推得令{t}月、向令{prev}月；原书「{e['原书月份']}」")
assert len(bad) == 7
say('【1 月卦得令】'); [say('  ' + b) for b in bad]

# 2. 真贵人禄马（¶4180–4198 起例；¶4192 与重出段 ¶4193 互校）
def zhen(gz):
    g, z = gz
    return [hudun(g, LU[g]), hudun(g, MA[z]), hudun(g, GUI[g][0]), hudun(g, GUI[g][1])]
assert zhen('甲子')[2:] == ['丁丑', '辛未']  # ¶4202 例：甲子生人阳贵丁丑、阴贵辛未
for gz, want in (('丙辰', '阴贵丁酉'), ('己未', '禄庚午'), ('丙子', '马庚寅'), ('乙未', '阳贵戊子 阴贵甲申')):
    say(f'【2 真贵人禄马】{gz}：推 禄{zhen(gz)[0]} 马{zhen(gz)[1]} 阳贵{zhen(gz)[2]} 阴贵{zhen(gz)[3]}（核定 {want}）')
if paras:
    s92, s93 = paras[4192], paras[4193]
    assert '丙辰、癸巳、庚寅、己亥、工酉' in s92 and '丙辰、癸巳、庚寅、己亥、辛酉' in s93
    assert '庚罕' in s92 and '己未、庚戌' in s93
    say('  ¶4192 丙辰组阴贵作「工酉」（＝丁酉，形近）、¶4193 作「辛酉」；¶4192 己未组禄作「庚罕」（＝庚午）、¶4193 作「庚戌」')

# 3. 五气胎元（赤天火 ¶1127–1129；¶927）
for gz in ('庚子', '壬子'):
    say(f'【3 赤天火胎】{gz} 纳音{nayin(gz)}，对火为「{rel("火", nayin(gz))}」')
assert rel('火', nayin('壬子')) == '生我' and rel('火', nayin('庚子')) == '我生'
for gz in ('乙巳', '丁巳', '己巳', '辛巳', '癸巳'):
    say(f'  素天金长生巳：{gz} 纳音{nayin(gz)}')

# 4. 律管三分损益（九进位）
def to9(x):  # x 以黄钟=81 计（寸=9 分），转「寸分厘毫丝忽」九进位
    parts, v = [], x / 9
    for _ in range(6):
        d = int(v + 1e-9); parts.append(d); v = (v - d) * 9
    return parts
order = ['黄钟', '林钟', '太簇', '南吕', '姑洗', '应钟', '蕤宾', '大吕', '夷则', '夹钟', '无射', '仲吕']
# 下生损一（×2/3）、上生益一（×4/3）交替；蕤宾重上生大吕（¶ 相生次序同 B089-律吕.json）
STEP = [2 / 3, 4 / 3, 2 / 3, 4 / 3, 2 / 3, 4 / 3, 4 / 3, 2 / 3, 4 / 3, 2 / 3, 4 / 3]
L, v = {'黄钟': 81.0}, 81.0
for n, k in zip(order[1:], STEP):
    v *= k; L[n] = v
assert to9(L['大吕'])[:4] == [8, 3, 7, 6]
yz, zl = to9(L['夷则']), to9(L['仲吕'])
assert yz[:4] == [5, 5, 5, 1] and zl == [6, 5, 8, 3, 4, 6]
say(f'【4 律管】夷则九进位 {yz[:4]}（原书五寸五分五厘五毫，鳌头 B013-v1-lvlv 同）；仲吕 {zl}（原书四丝五忽，鳌头同）')

# 5. 大壮九四（浑天纳甲：震外卦庚午庚申庚戌）
hj = load('B089-卦气候爻.json')
s = json.dumps(hj, ensure_ascii=False)
assert '"辟卦": "大壮", "爻": "四爻", "纳甲": "庚午"' in s
say('【5 大壮九四】本书浑天纳甲表推庚午（原书候爻图作壬午）')

# 6. 大将军还位（¶11625–11627）：甲己年卯上为丁卯，月建入中顺飞，丁卯回到震（卯）之月
JIA_JI_MONTHS = [hudun('甲', z) for z in '寅卯辰巳午未申酉戌亥子丑']
hit = [m for m in JIA_JI_MONTHS if fei(m, '丁卯') == '震']
assert hit == ['乙亥'], hit
say(f'【6 大将军还位】甲己年 12 个月建中只有 {hit} 使丁卯飞到震；原书「丙子」丁卯落{fei("丙子", "丁卯")}（协纪卷三十四引《宗镜》作乙亥）')

# 7. 飞宫例题：先用 ¶4208 校法，再算 ¶11027
assert [fei('癸未', x) for x in ('甲申', '戊子', '己卯', '丁亥')] == ['乾', '坎', '兑', '离']  # ¶4208 原例全合
c = '癸酉'  # 己亥年八月
r = {'官星甲戌': fei(c, '甲戌'), '马己巳': fei(c, hudun('己', MA['亥'])), '阳贵丙子': fei(c, hudun('己', '子')), '阴贵壬申': fei(c, hudun('己', '申'))}
say(f'【7 ¶11027】己亥年八月癸酉入中：{r}；原书 官乾、马兑、阳贵艮、阴贵坎')
assert r['官星甲戌'] == '乾' and r['马己巳'] == '兑' and r['阴贵壬申'] == '坎' and r['阳贵丙子'] == '艮'  # 四项全合原书

# 8. 玉女返闭：每三日一组，第三日地户＝下一组天门
yn = load('B089-qimen-tables.json')['玉女返闭十二日']
for i in (2, 5, 11):
    assert yn[i]['地户'] == yn[(i + 1) % 12]['天门']
say(f"【8 玉女返闭】寅、巳、亥日地户皆为下一组天门；申日原书地户「{yn[8]['地户']}」，按例当为下一组天门「{yn[9]['天门']}」")

# 9. 伐木、起工、动土与《玉匣记》（sources/text 维基文库本）
yx = (ROOT / 'sources/text/yuxiaji.wikisource-r2637999.wiki').read_text(encoding='utf-8')
def ylist(title):
    m = re.search(r'== 民俗吉凶日篇　' + title + r' ==\n(.+)\n', yx)
    t = m.group(1).replace('已', '己').replace('王午', '壬午').replace('醜', '丑')
    return re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', t)
qz = load('B089-卷六-起造吉凶日.json')['吉日（通用）']
fm_b = [x.rstrip('?') for x in qz['伐木吉日(¶5171)']]
fm_y = ylist('入山伐木吉日')
assert len(fm_b) == len(fm_y) == 25
diff = [(i + 1, a, b) for i, (a, b) in enumerate(zip(fm_b, fm_y)) if a != b]
say(f'【9 伐木】本书与玉匣记逐位不同：{diff}')
assert diff == [(10, '壬申', '甲申')]
qg_b, qg_y = qz['起工架马吉日(¶5209)'], ylist('起工架馬吉日')
say(f'【9 起工】本书 {len(qg_b)} 日、玉匣记 {len(qg_y)} 日；本书多 {sorted(set(qg_b) - set(qg_y))}、少 {sorted(set(qg_y) - set(qg_b))}；本书第5位 {qg_b[4]}、第10位 {qg_b[9]}')
assert set(qg_y) - set(qg_b) == set() and set(qg_b) - set(qg_y) == {'丙寅'}
pj_b, pj_y = qz['动土平基填基吉日(¶5171–5173)'], ylist('平基吉日')
say(f'【9 平基】本书少 {sorted(set(pj_y) - set(pj_b))}、多 {sorted(set(pj_b) - set(pj_y))}；玉匣记动土篇：戊午日忌动土 = {"戊午日、黃帝死日忌動土" in yx}')

# 10. 竖造宜日与本表忌神相撞 17 处，按 ¶5325「实要忌」名目分两类
zz = load('B089-卷六-起造吉凶日.json')['竖造吉凶日定局']['宜日与本表忌日相撞']
SHI_JI = ('火星', '伏断', '冰消瓦陷', '子午头杀', '天贼', '地贼', '正四废', '转杀')
hard = [x for x in zz if any(k in x.split('：')[1] for k in SHI_JI)]
assert len(zz) == 17 and len(hard) == 5
say(f'【10 竖造相撞】17 处；落在 ¶5325「实要忌」名目的 {len(hard)} 处：{hard}；其余 12 处为黑道、天罡荒芜、天火狼籍')

# 11. 鲁班杀 ¶5281–5283：甲己日在辰
say('【11 鲁班杀】¶5283「申戌日…向辰方犯之」：辰方属甲己日，申非天干，当作甲戌')

# 12. 透地龙：与 B090《罗经解定》六十龙立成次序互核
b90 = [r['龍'] for r in load('B090-六十龍立成.json')['rows']]
seq = list(dict.fromkeys(b90))
assert seq[seq.index('乙亥'):seq.index('乙亥') + 5] == ['乙亥', '丁亥', '己亥', '辛亥', '癸亥']
tl = load('B089-卷三-透地六十龙.json')['龙']
hai = [(e['龙'], e['段'], e['起']) for e in tl if e['龙'][1] == '亥']
say(f'【12 透地亥龙】本书 {hai}；B090 次序 乙亥（戌3乾7）→丁亥（正乾）→己亥（乾5亥5）→辛亥（正亥）→癸亥')

# 13. 司天在泉：与 B051《素问》运气六十年互核
yq = {y['ganzhi']: y for y in load('B051-yunqi-60.json')['years']}
for gz in ('乙卯', '乙巳', '癸卯', '丙子', '丙午'):
    say(f"【13 运气】{gz}：B051 司天{yq[gz]['sitian']} 在泉{yq[gz]['zaiquan']} 大运{yq[gz]['dayun']['wuxing']}{yq[gz]['dayun']['taiguo_buji']}")
assert yq['乙卯']['zaiquan'] == '少陰君火' and yq['乙巳']['sitian'] == '厥陰風木' and yq['癸卯']['zaiquan'] == '少陰君火'

# 14. 黄罗紫檀十二星环序：与 B078 卷十二定局互核
b78 = next(t for t in load('B078-j11-12a.json')['tables'] if t['id'] == 'j12-guanya-huangluo') if isinstance(load('B078-j11-12a.json'), dict) and 'tables' in load('B078-j11-12a.json') else None
if b78 is None:
    raw = json.dumps(load('B078-j11-12a.json'), ensure_ascii=False)
    ring = re.findall(r'\["(\S{2})（[吉凶]）", "(?:子癸|丑艮|寅甲|卯乙|辰巽|巳丙|午丁|未坤|申庚|酉辛|戌乾|亥壬)"', raw)
else:
    ring = [r[0][:2] for r in b78['rows']]
want = ['中皇', '德星', '荣耀', '灾神', '刑祸', '奸隶', '黄罗', '紫檀', '宥神', '伏罪', '显星', '狱符']
assert ring[:12] == want, ring
say(f'【14 黄罗紫檀】B078 卷十二定局星序 = {"、".join(ring[:12])}（与 07 稿由两例反推之环序全同）')

# 15. 长短星（¶10376–10378）与协纪卷三十五《历例》长短星表互核
CN = {'初一': 1, '初二': 2, '初三': 3, '初四': 4, '初五': 5, '初六': 6, '初七': 7, '初八': 8, '初九': 9, '初十': 10, '十二': 12, '十四': 14, '十五': 15, '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20, '廿二': 22, '廿五': 25}
cd = load('B089-j11-zayong.json')['changduan']
chang = [CN[x] for x in cd['长星（原样逐月）'][0]]
duan = [CN[x] for x in cd['短星（原样逐月）'][0]]
XJ_C = [[7], [4], [1], [9], [15], [10], [8], [2, 5], [3, 4], [1], [12], [9]]
XJ_D = [[21], [19], [16], [25], [25], [20], [22], [18, 19], [16, 17], [14], [22], [25]]
cbad = [i + 1 for i in range(12) if chang[i] not in XJ_C[i]]
dbad = [i + 1 for i in range(12) if duan[i] not in XJ_D[i]]
assert cbad == [8, 9, 10, 11, 12] and dbad == [1]
assert chang[7:10] == [XJ_C[9][0], XJ_C[10][0], XJ_C[11][0]] and chang[10:] == [XJ_D[7][0], XJ_D[8][0]]
say(f'【15 长短星】长星不合月 {cbad}：本书八至十月＝协纪十至十二月之数，十一、十二月＝协纪八、九月短星之数（错位）；短星只正月不合（廿二／协纪廿一）')

print('\n'.join(out))
print('yiwu_check ok')
