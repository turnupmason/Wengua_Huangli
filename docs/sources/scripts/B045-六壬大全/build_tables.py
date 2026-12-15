# B045《六壬大全》机读表生成（S4）：课目六十五（刻本校）、毕法一百法、起例（寄宫／贵人／先天贵神图／补论／旬表）、
# 出军忌日（卷四、卷五）、知识稿各表汇编，以及已有 shensha／fenye 两份 JSON 的 .txt 对照本。
# 用法：python3 -X utf8 -P -E build_tables.py <b045.txt> <docs/knowledge/liuren 目录> <docs/sources/data 目录>
# b045.txt 由 scripts/ext.py 从交付 docx 抽出（段号＝docx body 元素序号）。刻本＝NLC892《秘藏大六壬大全善本》第1冊扫描 PDF。
import json, os, re, sys
src, kdir, out = sys.argv[1:4]
P = {}
for l in open(src, encoding='utf-8'):
    n, t = l.rstrip('\n').split('\t', 1); P[int(n)] = t
Z = "子丑寅卯辰巳午未申酉戌亥"; G = "甲乙丙丁戊己庚辛壬癸"
J60 = [G[i % 10] + Z[i % 12] for i in range(60)]
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = '《六壬大全》交付 docx（台账 B045，sha256 35e5ae72…）；刻本＝NLC892《秘藏大六壬大全善本》十三卷第1冊扫描 PDF（sha256 b40397ea…）'
MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
NORM = str.maketrans({'已': '巳', '夘': '卯', '戍': '戌'})

def dump(name, obj, txt_lines):
    json.dump(obj, open(os.path.join(out, name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    head = [f'# {obj.get("_title", name)}', f'# {REVIEW}；机读版 {name}.json；生成脚本 docs/sources/scripts/B045-六壬大全/build_tables.py', '']
    open(os.path.join(out, name + '.txt'), 'w', encoding='utf-8').write('\n'.join(head + txt_lines) + '\n')

def gz_list(s):
    s = re.sub(r'[已巳](?=[子丑寅卯辰午未申酉戌亥夘戍])', '己', s)  # 干位的「已／巳」＝己（如「已卯」「已酉」）
    return re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', s.translate(NORM))

def month_gz(text):
    # 「正月己卯、戊辰，二月辛巳……」→ {月: [干支…]}
    parts = re.split(r'(十一|十二|正|二|三|四|五|六|七|八|九|十)月', text)
    res = {}
    for i in range(1, len(parts) - 1, 2): res[parts[i]] = gz_list(parts[i + 1])
    return res

def month_zhi(text):
    # 「正戌，二辰，三亥……」或「正月巳、二月午……」→ 十二格
    toks = re.findall(r'(十一|十二|正|二|三|四|五|六|七|八|九|十)月?\s*(?:在)?([子丑寅卯辰巳午未申酉戌亥])', text.translate(NORM))
    d = dict(toks); return [d.get(m) for m in MON]

def rule(start, step, cyc=12):
    # 正月起 start，每月走 step 位（顺为正、逆为负），cyc 为几位一轮（四仲／六阳等用 step=±3／±2）
    i = Z.index(start); return [Z[(i + step * k) % 12] for k in range(12)]

# ---------- 1 课目六十五（刻本 PDF p40–p42，叶卅一至卅三） ----------
KE = [(1,'元首','乾',''),(2,'重审','坤',''),(3,'知一','比',''),(4,'涉害','坎',''),(5,'遥克','睽',''),(6,'昴宿','履',''),(7,'别责','',''),
(8,'八专','同人',''),(9,'伏吟','艮',''),(10,'返吟','震',''),(11,'三光','贲',''),(12,'三阳','晋','四顺'),(13,'三奇','豫',''),(14,'六仪','兑',''),
(15,'时太','泰','天恩'),(16,'龙德','萃',''),(17,'官爵','益',''),(18,'富贵','大有',''),(19,'轩盖','升',''),(20,'铸印','鼎',''),(21,'斲轮','颐',''),
(22,'引从','涣',''),(23,'亨通','渐',''),(24,'繁昌','咸','德孕 旺孕'),(25,'荣华','师',''),(26,'德庆','需',''),(27,'合欢','井',''),(28,'和美','丰',''),
(29,'斩关','遯',''),(30,'闭口','谦','刑德'),(31,'游子','观',''),(32,'三交','姤',''),(33,'乱首','',''),(34,'赘婿','旅',''),(35,'冲破','夬',''),
(36,'淫泆','既济',''),(37,'芜淫','小畜',''),(38,'解离','',''),(39,'孤寡','',''),(40,'地盘','','孤寡第二句；刻本框作课名'),(41,'度厄','剥',''),
(42,'无禄','否',''),(43,'绝嗣','',''),(44,'迍福','屯',''),(45,'侵害','损','凌犯'),(46,'刑伤','讼',''),(47,'二烦','明夷',''),(48,'天祸','大过',''),
(49,'天狱','噬嗑',''),(50,'天寇','蹇',''),(51,'天网','蒙','罗网'),(52,'魄化','蛊','丧魄 飞魂'),(53,'三阴','中孚','四逆'),(54,'龙战','离',''),
(55,'死奇','未济','死绝'),(56,'灾厄','归妹',''),(57,'殃咎','解','伏殃'),(58,'九丑','小过',''),(59,'鬼墓','困','鬼呼 丧门 五坟四煞'),(60,'励德','随',''),
(61,'盘珠','大壮','即天心格 回还格'),(62,'全局','大畜',''),(63,'玄胎','家人',''),(64,'连珠','复','间传 撞支 巽 撞干'),(65,'六纯','革','新故 拘检 始终')]
KE_YE = {**{n: ('p40', '叶卅一') for n in range(1, 22)}, **{n: ('p41', '叶卅二') for n in range(22, 44)}, **{n: ('p42', '叶卅三') for n in range(44, 66)}}
# 底本卦配：读知识稿 1.8 表（底本 段621–684 原样序号与卦）
md = open(os.path.join(kdir, 'B045-六壬大全.md'), encoding='utf-8').read().split('\n')
di = {}
s = md.index(next(l for l in md if l.startswith('| 序 | 课 | 卦 |')))
for l in md[s + 2:]:
    if not l.startswith('|'): break
    c = [x.strip() for x in l.strip('|').split('|')]
    for j in range(0, 9, 3):
        if c[j] and c[j + 1] and c[j + 1][0] != '（': di[c[j + 1]] = (c[j], c[j + 2])
ALIAS = {'昴宿': '昴星', '时太': '时泰', '荣华': '荣华', '斲轮': '斫轮'}
# 底本段：刻本 1–41 → 段620+n；42、43 → 段662（底本并成一条）；44–65 → 段618+n
seg = lambda n: 620 + n if n <= 41 else (662 if n <= 43 else 618 + n)
kemu, diff, tl = [], [], []
for n, name, gua, fu in KE:
    dn = di.get(ALIAS.get(name, name))
    row = {'序': n, '课': name, '卦': gua, '附': fu, '刻本': f'PDF {KE_YE[n][0]}（{KE_YE[n][1]}）', '底本段': seg(n), '底本原文': P[seg(n)],
           '底本序卦': f'{dn[0]} {dn[1]}' if dn else '（底本无此课名）'}
    if dn and (dn[1].replace('（重出）', '').replace('遁', '遯') != (gua or '（缺）')): diff.append(f'{n} {name}：刻本「{gua or "无卦"}」，底本「{dn[1]}」')
    kemu.append(row)
    tl.append(f'{n:>2} {name:<4} 卦 {gua or "—":<3} {fu}　刻本 {row["刻本"]}　底本段{row["底本段"]}（底本 {row["底本序卦"]}）')
dump('B045-kemu', {'_title': '《六壬大全》卷一课目六十五（刻本校）', '_source': SRC, '_review': REVIEW,
    '_note': '序、课、卦、附＝刻本卷之一叶卅一至卅三原刻（附＝卦下小字别名）；底本原文＝交付 docx 同条歌诀；底本序卦＝底本原样（底本把无禄、绝嗣并成一条，自迍福至九丑序号与卦配错一位，见存疑 Y049、Y050）',
    '课目': kemu, '刻本与底本卦配不同': diff}, tl + ['', '## 刻本与底本卦配不同'] + diff)

# ---------- 2 毕法一百法 ----------
CN = {c: i for i, c in enumerate('〇一二三四五六七八九')}
def cn2i(s):
    if s == '一百': return 100
    if '十' in s:
        a, _, b = s.partition('十'); return (CN[a] if a else 1) * 10 + (CN[b] if b else 0)
    v = 0
    for ch in s: v = v * 10 + CN[ch]
    return v
fa = {}
for n in range(5568, 5618):
    for m in re.finditer(r'第([一二三四五六七八九十百]+)法：([^，。]+)', P[n]):
        k = cn2i(m[1])
        if n == 5593 and m[2].startswith('罡塞鬼户'): k = 52  # 存疑 Y315：底本误作第五十三法
        fa[k] = {'法': k, '赋句': m[2].strip(), '赋段': n}
for n in range(5619, 6130):
    m = re.match(r'^(\S+?)第?([一二三四五六七八九十〇]{1,2}|一百)(?:\s|$)', P[n])
    if m:
        k = cn2i(m[2])
        if k in fa and '正文段' not in fa[k]: fa[k].update({'正文标题': m[1], '正文段': n})
bifa = [fa[k] for k in sorted(fa)]
dump('B045-bifa', {'_title': '《六壬大全》卷十一、十二《毕法赋》一百法', '_source': SRC, '_review': REVIEW,
    '_note': '赋句＝段5568–5617 赋文；正文标题／正文段＝各法释文起段（标题末「第N」记法号）；刻本第1冊不含此二卷',
    '法': bifa}, [f'{b["法"]:>3} {b["赋句"]}　赋段{b["赋段"]}　正文段{b.get("正文段", "—")} {b.get("正文标题", "")}' for b in bifa])

# ---------- 3 起例 ----------
ji = {g: z for gs, z in re.findall(r'([甲乙丙丁戊己庚辛壬癸]+)(?:课原来|课)?([子丑寅卯辰巳午未申酉戌亥])', P[3]) for g in gs}
gui = {}
for piece in P[1529].split('，'):
    m = re.match(r'^(六?)([甲乙丙丁戊己庚辛壬癸]+)\S*?([子丑寅卯辰巳午未申酉戌亥]{2})$', piece)
    if not m: continue
    gs = '辛' if m[1] else m[2]  # 「六壬逢马虎」：壬已见「壬癸蛇兔」，按通行歌作六辛
    for g in gs: gui[g] = {'昼': m[3][0], '夜': m[3][1]}
XTGS = {'子': '甲 庚', '丑': '癸 己', '寅': '丙', '卯': '戊 丁', '辰': '', '巳': '丁 戊', '午': '丙', '未': '癸 乙 己', '申': '甲 庚', '酉': '辛 壬', '戌': '', '亥': '壬 辛'}
xun = []
for i in range(6):
    h = J60[i * 10]; days = J60[i * 10:i * 10 + 10]; zs = [d[1] for d in days]
    xun.append({'旬首': h, '空亡': ''.join(z for z in Z if z not in zs), '丁神': days[3][1], '旬尾': days[9][1],
                '旬奇': {0: '丑', 1: '丑', 2: '子', 3: '子', 4: '亥', 5: '亥'}[i]})
bulun = {n: {'段': n, '原文': P[n], '日': gz_list(P[n])} for n in range(686, 694)}
qili = {'_title': '《六壬大全》卷一起例（寄宫、贵人、先天贵神图、补论、旬表）', '_source': SRC, '_review': REVIEW,
    '十干寄宫': {'段': 3, '原文': P[3], '表': ji},
    '昼夜贵人': {'段': 1529, '原文': P[1529], '表': gui, '注': '卷四《贵人歌》；每句前一支昼、后一支夜；底本「六壬逢马虎」，壬已见「壬癸蛇兔」，此句当为六辛（知识稿 1.3）'},
    '先天贵神图': {'刻本': 'PDF p44（叶卅五，版心「先天贵神」）', '底本段': 694, '说明': P[694],
        '图上各支旁注干': XTGS, '注': '刻本图上十二支旁刻诸干（昼夜未分注）；乙只见于未，另一位刻本图上未见；辰戌不坐。刻本段末作「其说甚有理而近用」（底本作「近不用」，存疑 Y051）；书中别无用此图起贵之例，只录不实现'},
    '补论': list(bulun.values()),
    '旬表': {'说明': '按六十甲子推算；旬奇据段3327（甲子甲戌旬丑、甲申甲午旬子、甲辰甲寅旬亥），丁神＝本旬丁所配支，闭口＝旬尾加旬首（段650、3806）', '表': xun}}
tl = ['## 十干寄宫（段3）', '  ' + ' '.join(f'{g}{ji[g]}' for g in G), '', '## 昼夜贵人（段1529）'] + [f'  {g} 昼{gui[g]["昼"]} 夜{gui[g]["夜"]}' for g in G if g in gui]
tl += ['', '## 先天贵神图（刻本 PDF p44）'] + [f'  {z}：{XTGS[z] or "（不坐）"}' for z in Z]
tl += ['', '## 补论（段686–693）'] + [f'  段{b["段"]}：{b["原文"]}' for b in bulun.values()]
tl += ['', '## 旬表（推算）'] + [f'  {x["旬首"]}旬 空{x["空亡"]} 丁神{x["丁神"]} 旬尾{x["旬尾"]} 旬奇{x["旬奇"]}' for x in xun]
dump('B045-qili', qili, tl)

# ---------- 4 出军忌日（卷四段1558、卷五段1822、1827–1848）与十恶大败（段6119） ----------
ri = {}
def add(name, n, months=None, **kw): ri[name] = {'段': n, '原文': P[n], **({'正月至十二月': months} if months else {}), **kw}
add('天火狼藉', 1828, rule('子', 3))
add('八龙七鸟九虎十蛇', 1830, None, 按季={'春': ['甲子', '乙亥'], '夏': ['丙子', '丁亥'], '秋': ['庚子', '辛亥'], '冬': ['壬子', '癸亥']})
add('归忌', 1831, ['丑', '寅', '子'] * 4)
add('天罡', 1833, month_zhi(P[1833])); ri['天魁'] = {'段': 1833, '正月至十二月': [Z[(Z.index(z) + 6) % 12] for z in month_zhi(P[1833])], '注': '天罡对冲'}
add('兵禁', 1835, rule('寅', -2))
add('大败（咸池）', 1836, rule('卯', -3))
add('月厌', 1838, rule('戌', -1))
for k, n in (('受死', 1839), ('龙虎', 1840), ('罪至', 1841), ('飞廉大煞', 1842), ('六不成（大败）', 1844)): add(k, n, month_zhi(P[n]))
add('五不归', 1843, None, 逐月=month_gz(P[1843]))
add('八绝', 1845, None, 逐月=month_gz(P[1845]))
add('六穷', 1846, None, 每月=[4, 19, 28])
add('天乙绝气', 1558, None, 每月='正月初六起，逐月加一日，至十二月十七（月序＋5）')
add('往亡', 1558, ['寅', '巳', '申', '亥', '卯', '午', '酉', '子', '辰', '未', '戌', '丑'])
add('章光（归忌）', 1558, None, 按孟仲季={'孟': '乙丑', '仲': '丙寅', '季': '甲子'})
add('四绝（四穷）', 1822, None, 按季={'春': ['庚午', '庚申', '乙亥'], '夏': ['壬戌', '丙寅', '丁亥'], '秋': ['甲辰', '乙丑', '辛亥'], '冬': ['丙午', '壬辰', '癸亥']}, 一说='四立前一日')
add('五帝死葬', 1558, None, 日=gz_list(P[1558].split('五帝日者')[1].split('。')[0]))
add('忌辰', 1558, None, 日=['乙巳', '丙辰', '丁巳', '癸亥'])
add('触水龙', 1732, None, 日=['丙子', '丁丑', '癸未', '癸丑'], 亦凶=['戊寅', '己卯'], 卷五段2203=gz_list(P[2203]))
add('十恶大败', 6119, None, 日=gz_list(P[6119]))
tl = []
for k, v in ri.items():
    body = v.get('正月至十二月') and ' '.join(f'{m}{z}' for m, z in zip(MON, v['正月至十二月'])) or \
        json.dumps({x: y for x, y in v.items() if x not in ('段', '原文')}, ensure_ascii=False)
    tl.append(f'{k}（段{v["段"]}）：{body}')
dump('B045-chujun', {'_title': '《六壬大全》卷四、卷五出军忌日与十恶大败', '_source': SRC, '_review': REVIEW,
    '_note': '正月指寅月（节气月）。排法规则（「正月起寅逆行六阳」等）已按原文展开为十二格；五不归、八绝原文逐月列干支（已／巳、戍／戌已规范）；刻本第1冊不含卷四、卷五',
    '日': ri}, tl)

# ---------- 5 知识稿各表汇编 ----------
files = ['B045-六壬大全.md'] + sorted('B045/' + f for f in os.listdir(os.path.join(kdir, 'B045')) if f.endswith('.md') and not f.startswith('00'))
tabs = []
for f in files:
    L = open(os.path.join(kdir, f), encoding='utf-8').read().split('\n'); h = ''; i = 0
    while i < len(L):
        if L[i].startswith('#'): h = L[i].lstrip('# ').strip()
        if L[i].startswith('|') and i + 1 < len(L) and re.match(r'^\|[\s:|-]+\|$', L[i + 1]):
            hd = [c.strip() for c in L[i].strip().strip('|').split('|')]; rows = []; i += 2
            while i < len(L) and L[i].startswith('|'):
                rows.append([c.strip() for c in L[i].strip().strip('|').split('|')]); i += 1
            tabs.append({'文件': 'docs/knowledge/liuren/' + f, '节': h, '表头': hd, '行': rows}); continue
        i += 1
tl = []
for t in tabs:
    tl += [f'## {t["文件"]} · {t["节"]}', '  ' + '｜'.join(t['表头'])] + ['  ' + '｜'.join(r) for r in t['行']] + ['']
dump('B045-biao', {'_title': '《六壬大全》知识稿各表汇编', '_source': SRC, '_review': REVIEW,
    '_note': '自 docs/knowledge/liuren/B045-六壬大全.md 与 B045/03–11 各稿逐表抽出（覆盖清单、逐段稿除外），表头、行原样；每表所据段号见各表「段」列或所在节', '表': tabs}, tl)

# ---------- 6 已有两份 JSON 的 .txt 对照本 ----------
def flat(o, pre=''):
    if isinstance(o, dict):
        for k, v in o.items(): yield from flat(v, f'{pre}{k}' if not pre else f'{pre} · {k}')
    elif isinstance(o, list) and all(not isinstance(x, (dict, list)) for x in o):
        yield f'{pre}：' + ' '.join('○' if x is None else str(x) for x in o)
    elif isinstance(o, list):
        for i, x in enumerate(o): yield from flat(x, f'{pre}[{i}]')
    else: yield f'{pre}：{o}'
for name in ('B045-shensha', 'B045-fenye'):
    d = json.load(open(os.path.join(out, name + '.json'), encoding='utf-8'))
    open(os.path.join(out, name + '.txt'), 'w', encoding='utf-8').write(
        f'# {name}.json 对照本（逐键展开；○＝该格无）\n# {REVIEW}；生成脚本 docs/sources/scripts/B045-六壬大全/build_tables.py\n\n' + '\n'.join(flat(d)) + '\n')
print('课目', len(kemu), '卦配不同', len(diff), '| 毕法', len(bifa), '有正文段', sum('正文段' in b for b in bifa),
      '| 寄宫', len(ji), '贵人', len(gui), '| 出军忌日', len(ri), '| 知识稿表', len(tabs), '行', sum(len(t['行']) for t in tabs))
