# B011《象吉通书》上册 段 8435–17746（卷五 造命、卷六 造葬验课、又卷六 未来流年、卷七至卷九 奇门遁甲）→ 机读表 + 自检。
# 运行（仓库根目录）：python -X utf8 -P -E "docs/sources/scripts/B011-象吉通书/j05-09-build.py" [SCR]
#   SCR = extract.py 输出 B011-上.tsv 的目录（或环境变量 B011_SCR）。流年今推对照另需 node（j05-09-liunian-check.cjs）。
#   无 docx（交付本不在本机，创始人 2026-12-14 决定不再补）：不给 SCR 或目录里没有 B011-上.tsv 时，从现有 B011-j05-09-zaoming.json 读底稿，
#   套「据康熙本更正」覆盖表 KX_FIX 后只重生 zaoming.json/.txt（liunian、qimen 保持现有文件不动）。覆盖表可重复套用（已套过的跳过）。
# 输出：docs/sources/data/B011-j05-09-zaoming.json/.txt   卷五五行表、十神定局、翰林集要课例、富贵格定、卷六验课
#       docs/sources/data/B011-j05-09-liunian.json/.txt   又卷六 未来流年（同治三年甲子至癸亥，1864–1923）逐年逐月
#       docs/sources/data/B011-j05-09-qimen.json/.txt     卷七起例表、卷九格局表、卷八卷九阴阳遁一千八十局（推算复原）与 OCR 残行自检
# 录文：docx（OCR）逐段读，课例以康熙六十年二思堂刻本（实为同治间补刻印本，见 books/B011/kangxi.md）PDF 199–221 逐课对勘。
# 原印值记 printed，另记 an（按语，含依据）；改字只在 an 写明依据。AI 录入整理；创始人 2026-12-06 授权默认审定。
import os
import json, re, subprocess, sys, importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
DATA = ROOT / 'docs/sources/data'
SCR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(os.environ.get('B011_SCR', '/nonexistent'))  # extract.py 输出目录
HAVE_DOCX = (SCR / 'B011-上.tsv').exists()
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = 'B011《象吉通书》（魏明远著、陈明注，中医古籍出版社 2010）上册 docx，段号按 word/document.xml 全文 <w:p> 计'
SCRIPT = 'docs/sources/scripts/B011-象吉通书/j05-09-build.py'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
_NY = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
       '沙中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水']
NAYIN = {JIAZI[i]: _NY[i // 2] for i in range(60)}
L = (SCR / 'B011-上.tsv').read_text(encoding='utf-8').split('\n') if HAVE_DOCX else []
assert not HAVE_DOCX or len([x for x in L if x]) == 30090


def para(n):
    return L[n - 1].split('\t', 2)[2]


def month_ok(y, m):  # 五虎遁（本书卷五 年遁月诗诀，上 8443）
    s = {'甲': '丙', '己': '丙', '乙': '戊', '庚': '戊', '丙': '庚', '辛': '庚', '丁': '壬', '壬': '壬', '戊': '甲', '癸': '甲'}[y[0]]
    return GAN[(GAN.index(s) + (ZHI.index(m[1]) - 2) % 12) % 10] == m[0]


def hour_ok(d, h):  # 五鼠遁（本书卷五 日遁时诗诀，上 8445–8446）
    s = {'甲': '甲', '己': '甲', '乙': '丙', '庚': '丙', '丙': '戊', '辛': '戊', '丁': '庚', '壬': '庚', '戊': '壬', '癸': '壬'}[d[0]]
    return GAN[(GAN.index(s) + ZHI.index(h[1])) % 10] == h[0]


# ============================================================ 卷五 五行基础表
def changsheng(g):
    order = '长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养'.split()
    start = {'甲': '亥', '丙': '寅', '戊': '寅', '庚': '巳', '壬': '申', '乙': '午', '丁': '酉', '己': '酉', '辛': '子', '癸': '卯'}[g]
    yang = GAN.index(g) % 2 == 0
    return {ZHI[(ZHI.index(start) + (i if yang else -i)) % 12]: order[i] for i in range(12)}


# ============================================================ 据康熙本更正（2026-12-14，见 books/B011/kx-j05.md、kx-y4j06.md）
# (课表, 段) → 改柱 {柱序: (干支, 纳音印)} 或改康熙本标目；printed＝docx 印值，an＝改值依据。只记按语的不改四柱。
KX_FIX = {
    ('卷六经验课式', 10792): {'柱': {0: ('癸未', '木')}, 'printed': '辛未木',
                         'an': '据康熙本更正：年柱 docx「辛未木」，康熙本 PDF 217 下栏清楚作「癸未木」，癸年卯月正为乙卯，合五虎遁（kx-y4j06 Y-13；原记无从核定，撤销）'},
    ('卷六经验课式', 10807): {'柱': {3: ('丙申', '火')}, 'printed': '丙午水',
                         'an': '据康熙本更正：时柱 docx「丙午水」，康熙本 PDF 217 下栏作「丙申火」，丙日申时正为丙申，仍合「三丙」（kx-y4j06 Y-14；原「作者设课」之说撤销）'},
    ('卷六经验课式', 10351): {'标目': '炎上格自三合', 'printed': '炎上格（即三合）', 'an': '据康熙本更正：PDF 213 标目作「炎上格自三合」（kx-y4j06 Y-17）'},
    ('卷六经验课式', 10543): {'标目': '干支不什格', 'printed': '', 'an': '据康熙本补标目：PDF 215 上栏「干支不什格」（kx-y4j06 Y-17）'},
    ('卷六经验课式', 10567): {'标目': '三奇贵格', 'printed': '', 'an': '据康熙本补标目：PDF 216 上栏「三奇贵格」（kx-y4j06）'},
    ('卷六经验课式', 10672): {'标目': '杂课集评', 'printed': '', 'an': '据康熙本补标目：PDF 219 上栏「杂课集评」（kx-y4j06）'},
    ('卷六经验课式', 10923): {'标目': '杂格', 'printed': '', 'an': '据康熙本补标目：PDF 220 下栏「杂格」（kx-y4j06 Y-17）'},
    ('翰林集要课例', 9392): {'printed': '乙酉', 'an': '两说并存：年柱 docx 作乙酉（四乙酉），康熙本 PDF 200 作乙卯；两者遁法皆合（kx-j05 j05-17），四柱照 docx'},
    ('翰林集要课例', 9946): {'printed': '', 'an': '康熙本 PDF 206 月柱、日柱互倒（乙巳、庚申水、甲申、丁丑），据 docx 与五虎遁、五鼠遁仍作乙巳、甲申、庚申、丁丑，庚申纳音木（kx-j05 j05-18）'},
}
FG_KX_AN = {'庚子庚辰庚申壬午': '康熙本 PDF 208 月柱刻「庚辰土」，据 docx 与六十甲子纳音（白蜡金）作金（kx-j05 j05-19）'}


def apply_kx(zao):
    for (tab, duan), fx in KX_FIX.items():
        rec = next(r for r in zao[tab] if r['段'] == duan)
        if any(e['an'] == fx['an'] for e in rec.get('康熙本更正', [])):
            continue  # 已套过
        for i, (gz, ny) in fx.get('柱', {}).items():
            rec['柱'][i] = {'干支': gz, '纳音印': ny, '注': rec['柱'][i]['注']}
            rec['四柱'][i] = gz
        if '柱' in fx:
            gzs, ps = rec['四柱'], rec['柱']
            rec['检'] = {'年月合遁': month_ok(gzs[0], gzs[1]), '日时合遁': hour_ok(gzs[2], gzs[3]),
                        '纳音不合': [p['干支'] + p['纳音印'] for p in ps if p['纳音印'] in '金木水火土' and p['纳音印'] and NAYIN[p['干支']][-1] != p['纳音印']]}
            assert rec['检']['年月合遁'] and rec['检']['日时合遁'] and not rec['检']['纳音不合'], (duan, rec['检'])
            rec['an'] = [fx['an']]  # 旧按语被更正取代，docx 印值记在 printed
        else:
            rec['an'] = rec['an'] + [fx['an']]
        if '标目' in fx:
            rec['格（康熙本标目）'] = fx['标目']
        rec.setdefault('康熙本更正', []).append({'printed': fx['printed'], 'an': fx['an']})
    for k, v in FG_KX_AN.items():
        zao['富贵格定_an'].setdefault(k, v)
    return zao


def dump(name, obj, txt):
    (DATA / f'{name}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')
    (DATA / f'{name}.txt').write_text('\n'.join(txt) + '\n', encoding='utf-8')


def zao_txt(zao):
    t = [f'# B011 卷五、卷六 造命（{zao["_source"]}）', f'# {REVIEW}；机读版 B011-j05-09-zaoming.json；生成脚本 {SCRIPT}', '',
         '## 十干生旺死墓（阳顺阴逆）']
    for g in GAN:
        t.append(f'  {g}：' + ' '.join(f'{z}{v}' for z, v in zao['十干生旺死墓'][g].items()))
    t += ['', '## 地支藏干分数（上 8557）'] + [f'  {z}宫：' + '、'.join(v) for z, v in zao['地支藏干分数'].items()]
    t += ['', '## 天干变动年月日时定局（十神；横推直看）', '  山＼见 ' + ' '.join(GAN)]
    for r in zao['天干变动年月日时定局（十神）']:
        t.append(f'  {r["山"]}（{r["山干"]}）：' + ' '.join(r['printed']))
    t += ['  ' + a for a in zao['十神_an']]
    for title, key in (('翰林集要课例（卷五）', '翰林集要课例'), ('卷六 经验课式', '卷六经验课式')):
        t += ['', f'## {title}']
        for r in zao[key]:
            t.append(f'  [{r["段"]}] {r["格"]}：' + ' '.join(p['干支'] + p['纳音印'] + p['注'] for p in r['柱']) + f'｜{r["说明"]}')
            t += ['      按：' + a for a in r['an']]
    for k, v in zao['富贵格定'].items():
        t += ['', f'## 富贵格定·{k}'] + ['  ' + ' '.join(g + n for g, n in zip(c['四柱'], c['纳音印'])) for c in v]
    t += ['  按：' + v for v in zao['富贵格定_an'].values()]
    return t


if not HAVE_DOCX:
    z0 = json.loads((DATA / 'B011-j05-09-zaoming.json').read_text(encoding='utf-8'))
    dump('B011-j05-09-zaoming', apply_kx(z0), zao_txt(z0))
    n = sum(len(r.get('康熙本更正', [])) for k in ('翰林集要课例', '卷六经验课式') for r in z0[k])
    print(f'无 docx：从现有 zaoming.json 读底稿，套据康熙本更正 {n} 条＋富贵格定按语 {len(FG_KX_AN)} 条，只重生 zaoming（liunian、qimen 不动）')
    sys.exit(0)


SHISHEN = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七煞', '正官', '偏印', '正印']


def shishen(me, other):
    a, b = GAN.index(me), GAN.index(other)
    e = (b // 2 - a // 2) % 5          # 0 同我 1 我生 2 我克 3 克我 4 生我
    same = (a % 2) == (b % 2)
    return SHISHEN[e * 2 + (0 if same else 1)]


# 天干变动年月日时定局（上 8855–8887，横推直看；行首为山与山干）
SS_ROWS = [(8858, '甲寅山', '甲'), (8861, '乙卯巽山', '乙'), (8864, '丙午山', '丙'), (8867, '丁巳山', '丁'), (8870, '辰戌艮山', '戊'),
           (8873, '丑未坤山', '己'), (8876, '庚申乾山', '庚'), (8879, '辛酉山', '辛'), (8882, '壬子山', '壬'), (8885, '癸亥山', '癸')]
ss_table, ss_an = [], []
for n, shan, g in SS_ROWS:
    printed = re.findall('比肩|劫财|食神|伤官|偏财|正财|七煞|正官|偏印|正印', para(n + 2))
    calc = [shishen(g, x) for x in GAN]
    assert len(printed) == 10, (n, printed)
    diff = [(GAN[i], printed[i], calc[i]) for i in range(10) if printed[i] != calc[i]]
    for x in diff:
        ss_an.append(f'{shan}（{g}）见{x[0]}：原印「{x[1]}」，据本书他处（上 8735 六亲取用：我克者为财，阴阳同为偏）改作「{x[2]}」；本行前九格与推算全合，此格系「偏财」误重下行「偏印」')
    ss_table.append({'山': shan, '山干': g, 'printed': printed, '推': calc, '段': n + 2})
assert len(ss_an) == 1, ss_an      # 只「丑未坤山 己 见癸」一格原印偏印，当偏财

CANGGAN = {  # 上 8557 十二宫所藏（docx 表序；康熙本 PDF 170 为方框图，分数与此同）
    '子': ['癸水八分', '壬水三分'], '丑': ['己土五分', '辛金二分半', '癸水三分（附格）', '辛金初生（附格）'],
    '寅': ['甲木七分', '乙木二分', '丙火、戊土初生三分（附格）'], '卯': ['乙木七分', '甲木三分', '癸水初生（附格）'],
    '辰': ['戊土五分', '癸水二分半', '乙木二分半（附格）'], '巳': ['丙火四分', '戊土三分', '庚金初生三分（附格）'],
    '午': ['丙丁火八分', '己土二分半（附格）'], '未': ['丁火二分半', '己土五分', '乙木二分半', '乙木初生二分半（附格）'],
    '申': ['庚金七分', '辛金二分', '壬水初生一分', '丁火二分半'], '酉': ['辛金七分', '庚金三分', '己土丁火初生二分'],
    '戌': ['戊土五分', '辛金二分半', '丁火二分半为天门（附格）'], '亥': ['壬水七分', '癸水三分', '甲木初生（附格）']}
CANGGAN_NOTE = ('docx 8557–8607 表格为 OCR 重排，「附格」是表中夹在两宫之间的小格，归属按 docx 表序与康熙本 PDF 170 方框图位置；'
                '康熙本另有「十二支所藏」口诀：子宫单癸水，丑癸己辛逢，寅宫甲丙戊，卯中独乙木，辰藏癸戊乙，巳丙戊庚同，午宫丁己土，未丙乙己丁……')

# ============================================================ 课例（卷五 翰林集要、卷六 经验课式）
GZ_RE = re.compile(r'([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])([金木水火土次吉])?([^\s甲乙丙丁戊己庚辛壬癸]*)')
NOISE = re.compile(r'中国古代[民氏]俗[^\s]*集|象吉通书全集|中国古代民俗.又集')


def parse_ke(a, b):
    out, cur, sec = [], None, ''
    for line in L[a - 1:b]:
        n, t, x = line.split('\t', 2)
        x = NOISE.sub('', x.split(' [img:')[0]).strip()
        if not x:
            continue
        if 'T' not in t and re.fullmatch(r'[\u4e00-\u9fff（）]{2,10}格.*|杂课集[评平].*', x) and len(x) < 25:
            sec = x
            continue
        start = bool(re.match(r'^\s*(O|。|o|C）|○)\s*', x))
        body = re.sub(r'^\s*(O|。|o|C）|○)\s*', '', x).replace('壬甲金', '壬申金')
        toks = GZ_RE.findall(body)
        rest = GZ_RE.sub('', body).strip()
        if start or cur is None:
            if cur:
                out.append(cur)
            cur = {'docx小题': sec, '段': int(n), 'z': [], 'd': ''}
        if len(rest) > 12:
            cur['d'] += body
        else:
            cur['z'] += [''.join(t) for t in toks]
    if cur:
        out.append(cur)
    return [c for c in out if c['z']]


def pillar(tok):
    g, n, note = re.match(r'([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])([金木水火土次吉])?(.*)', tok).groups()
    return {'干支': g, '纳音印': n or '', '注': note}


# 各课改动：段 → (新四柱 tokens 或 None, 按语)；依据写在按语。「康熙本」= books/B011/kangxi.md 所记印本。
FIX = {
    9404: (None, '第二柱「癸亥金」：康熙本 PDF 201 同印金；癸亥纳音大海水，两本同误，据六十甲子纳音当作水'),
    9469: (None, '「庚戌土」：康熙本 PDF 201 同印土；庚戌纳音钗钏金，两本同误，当作金。说明文「高士玄格」「二德」「相主」康熙本作「高上玄格」「三德」「相生」'),
    9465: (None, '康熙本 PDF 201 甲申下多注「将军箭」'),
    9506: ('壬午木 戊申土克山阴府 戊申土克山阴府 戊午火'.split(), '首柱 docx「壬午火」：康熙本 PDF 201 作「壬午木」，与纳音杨柳木合，据改；「鷲」为「阴府」OCR 误'),
    9510: ('辛丑土 癸巳水 癸酉金 癸丑木'.split(), '末柱 docx「癸卯木」：康熙本 PDF 202 作「癸丑木」，癸日丑时正为癸丑（五鼠遁），纳音木合，据改'),
    9456: (None, '说明文 docx「辛纪登科」：康熙本 PDF 200 作「半纪登科」，据改'),
    9573: ('辛卯木 己亥木将军箭 辛未土克山 辛卯木'.split(), '次柱 docx「己亥水」：康熙本 PDF 202 作「己亥木」（平地木），据改；康熙本人名作「曹寻龙」'),
    9579: (None, '第三柱「癸未水」：康熙本 PDF 203 同印水；癸未纳音杨柳木，两本同误，当作木'),
    9618: ('甲寅水 丙寅火 丙午水 庚寅木'.split(), '首柱 docx「甲寅木」：康熙本 PDF 202 作「甲寅水」（大溪水），据改'),
    9620: (None, '康熙本 PDF 202 人名作「胡中六」'),
    9726: (None, '末柱「壬子水」：康熙本 PDF 204 同印水；壬子纳音桑柘木，两本同误，当作木'),
    9729: ('甲辰火 壬申金 壬申金 庚子土'.split(), 'docx「壬甲金」为「壬申金」OCR 误，康熙本 PDF 204 作壬申金；四柱遁法全合'),
    9735: ('丙辰土 壬辰水克山 甲申水克山 壬申金'.split(), 'docx 把下一课的「庚辰金阴府」与说明「书，六十年官至……」混入本课；据康熙本 PDF 205 分开'),
    9745: ('丁未水 丁未水 庚申木阴府 庚辰金阴府'.split(), 'docx 9740–9746 错行；据康熙本 PDF 205 复原为丁未、丁未、庚申、庚辰，说明「范公与南剑州叶尚书下祖坟，乾山，下后当年生尚书，六十年官至，庚见丁官，生旺有制」'),
    9788: (None, '「甲辰金」「戊辰火」：康熙本 PDF 204 同印；甲辰纳音覆灯火、戊辰纳音大林木，两本纳音互倒，当作甲辰火、戊辰木'),
    9843: ('乙丑金 己卯土 己酉土 丁卯火'.split(), '首柱 docx「己丑金」：康熙本 PDF 205 作「乙丑金」，乙丑海中金、乙年卯月正为己卯，据改'),
    9845: (None, '康熙本 PDF 206 作「丹庐子改葬父坟，坐丙子向，用巳辛命」，docx「母庐子」「坐丙壬向」「甲巳辛命」，两说并存'),
    9899: (None, '末柱「辛巳金」：康熙本 PDF 207 同；按五鼠遁丁日巳时为乙巳，辛巳属乙庚日；但「火败在卯，故克山为吉」需丁酉日火，日柱不能动。两本同，无从核定（已看 docx、康熙本）'),
    9907: (None, '说明「出四十四员官」：康熙本 PDF 207 作「八十四员官」，两说并存（康熙本字迹清楚，倾向八十四）'),
    9976: (None, '第三柱「甲申火」：康熙本 PDF 207 同印火；甲申纳音泉中水，两本同误，当作水'),
}
SPLIT_9954 = [
    {'段': 9954, 'z': '丙午水 辛丑土克山 丁酉火 壬寅金'.split(), 'd': '日主源地，壬辰水运，未山宜甲戊庚命，否则三伤，后富贵，盖月令辛金以生壬运，得日音制，吉。',
     'an': 'docx 9954–9975 两课错行合一；据康熙本 PDF 206 分开（康熙本首句作「白主源地」）'},
    {'段': 9975, 'z': '癸亥水 甲子金 甲申水 乙亥火阴府将军箭'.split(), 'd': '祝吉与信州张尚书下祖坟，乾山，初下时谓不好，后代代官员不绝，记曰：出一升麻子官。',
     'an': 'docx 9954–9975 两课错行合一；据康熙本 PDF 206 分开'}]
# 卷五 翰林集要 课属格：按康熙本 PDF 199–207 格名标目与上下栏读序（docx 标题位置错乱，见盘点）
GE5 = {}
for g, ks in {'天地同流格': [9340, 9342, 9347, 9352], '天元一气格': [9392, 9394, 9398, 9402, 9404],
              '地支一气格': [9409, 9411, 9452, 9454, 9456, 9459, 9462], '天干三朋格': [9465, 9469, 9506, 9510],
              '地支三朋格': [9513, 9515, 9518, 9524, 9527, 9566], '隔干三朋格': [9569, 9571, 9573, 9575, 9577, 9579],
              '隔支三朋格': [9616, 9618, 9620, 9622], '日月比和格': [9629, 9632], '双飞蝴蝶格': [9671, 9678],
              '三合会局格': [9681, 9684, 9686, 9688, 9723, 9726, 9729, 9731, 9733, 9735, 9745, 9776],
              '三奇格': [9782, 9786, 9788, 9790],
              '杂课集评': [9796, 9831, 9833, 9835, 9838, 9843, 9845, 9847, 9887, 9890, 9892, 9894, 9899, 9903, 9907],
              '平分阴阳格': [9946, 9950, 9954, 9975], '杂课集评格': [9976, 9981, 10020, 10022, 10027]}.items():
    for k in ks:
        GE5[k] = g
FIX6 = {
    10281: ('庚辰土 庚辰土 庚子土 庚辰土'.split(), '第三柱 docx「庚子水」：康熙本 PDF 212 作「庚子土」（壁上土），据改；三个「庚辰土」两本同印，庚辰纳音白蜡金，当作金'),
    10356: (None, '末柱「丁丑土」：康熙本 PDF 214 同印；丁丑纳音涧下水，两本同误，当作水'),
    10418: ('癸未木 辛酉木 丁丑水 乙巳火'.split(), '第三柱 docx「丁丑火」：康熙本 PDF 215 作「丁丑水」，据改'),
    10425: ('乙酉水 丁亥土 乙未金 己卯土'.split(), '末柱 docx「乙卯土」：康熙本 PDF 216 作「己卯土」，乙日卯时正为己卯，据改'),
    10430: ('丙戌土 癸巳水 丙辰土 戊子火'.split(), '次柱 docx「己未水」：康熙本 PDF 216 作「癸巳水」，丙年巳月正为癸巳，据改'),
    10477: ('丁亥土 丁未水 丁未水 丁未水'.split(), 'docx 后两柱作「□□□」：康熙本 PDF 213 作丁未水、丁未水，据补'),
    10484: (None, '末柱「己巳木」与次柱「己巳火」同干支异纳音：己巳纳音大林木，次柱据纳音与本课末柱改作木（康熙本此柱在折缝处，PDF 213–214 不可见）'),
    10543: (None, '「乙卯木」两见：乙卯纳音大溪水，据纳音当作水（康熙本未逐柱见）'),
    10558: (None, '次柱「庚申水」与末柱「庚申木」同干支异纳音：庚申纳音石榴木，据本课末柱与纳音改作木'),
    10609: (None, '「戊申木」：戊申纳音大驿土，据纳音当作土'),
    10663: (None, '末柱「乙未」：康熙本 PDF 218 同；按五鼠遁庚日未时为癸未。说明文明言「四课丁壬乙庚天合」，是作者为取天合设课，原书不误，不改（已看 docx、康熙本 PDF 218）'),
    10750: (None, '「己巳水」：己巳纳音大林木，据纳音当作木'),
    10792: (None, '「辛未木」：辛未纳音路旁土，据纳音当作土；年辛未而月乙卯，按五虎遁辛年卯月为辛卯，不合。无从核定（康熙本该页 PDF 216–217 未能逐柱辨清）'),
    10807: (None, '日丙午而时丙午，按五鼠遁丙日午时为甲午；说明文取「三丙」，是作者设课，原书如此'),
    10809: (None, '「甲午土」：甲午纳音沙中金，据纳音当作金；甲申年无甲午月（五虎遁当作庚午），说明文取「三朋专禄」四甲，作者设课，原书如此'),
    10814: (None, '乙未日而时乙未，按五鼠遁乙日未时为癸未；说明文取「三乙堆禄」，作者设课，原书如此'),
}
GE6_KX = {10281: '天元一气格', 10287: '地支同流格', 10297: '天元一气格', 10302: '地支同流格', 10307: '地支同流格', 10348: '地支同流格',
          10351: '炎上格（即三合）', 10356: '三合贵格', 10364: '三合贵格', 10372: '三合贵格', 10438: '天元一气格', 10477: '天元一气格',
          10479: '天元一气格', 10484: '天元一气格', 10489: '天元一气格', 10491: '天元一气格', 10496: '天元一气格', 10501: '天元一气格',
          10661: '三才备合格', 10663: '三才备合格', 10790: '三朋贵格'}


def build_ke(a, b, fix, ge_map, kx_map=None):
    raw = parse_ke(a, b)
    if a == 9338:
        raw = [c for c in raw if c['段'] not in (9954, 9975)] + SPLIT_9954
        raw.sort(key=lambda c: c['段'])
    res, issues = [], []
    for c in raw:
        k = c['段']
        z = c['z']
        an = [c['an']] if c.get('an') else []
        if k in fix:
            if fix[k][0]:
                z = fix[k][0]
            an.append(fix[k][1])
        if k == 9735:
            c['d'] = c['d'].split('书，六十年')[0]
        assert len(z) == 4, (k, z)
        ps = [pillar(t) for t in z]
        gz = [p['干支'] for p in ps]
        ny_bad = [p['干支'] + p['纳音印'] for p in ps if p['纳音印'] in '金木水火土' and p['纳音印'] and NAYIN[p['干支']][-1] != p['纳音印']]
        chk = {'年月合遁': month_ok(gz[0], gz[1]), '日时合遁': hour_ok(gz[2], gz[3]), '纳音不合': ny_bad}
        # 每个纳音不合、遁不合都必须在按语里有交代
        if (ny_bad or not chk['年月合遁'] or not chk['日时合遁']) and not an:
            issues.append((k, gz, chk))
        rec = {'段': k, '四柱': gz, '柱': ps, '说明': c['d'].replace(' ', ''), '检': chk, 'an': an}
        rec['格'] = ge_map.get(k, c.get('docx小题', '平分阴阳格'))
        rec['docx小题'] = c.get('docx小题', '平分阴阳格')
        if kx_map and k in kx_map:
            rec['格（康熙本标目）'] = kx_map[k]
        res.append(rec)
    assert not issues, issues
    return res


ke5 = build_ke(9338, 10029, FIX, GE5)
ke6 = build_ke(10279, 10982, FIX6, {}, GE6_KX)
print([r["段"] for r in ke5 if r["段"] not in GE5]); assert len(ke5) == 80 and len(ke6) == 70, (len(ke5), len(ke6))
assert all(r['段'] in GE5 for r in ke5)


# 富贵格定（上 10030–10101、10138–10182 葬埋；10189–10220 竖造）：docx 表 4 行（年月日时）× 每块若干课
def grid(a, b, widths):
    cells = []
    for line in L[a - 1:b]:
        n, t, x = line.split('\t', 2)
        m = re.search(r'([甲乙丙丁戊己庚辛壬癸巳][子丑寅卯辰巳午未申酉戌亥甲])([金木水火土次吉])', x)
        if m and 'T' in t:
            g = m.group(1).replace('巳未', '己未').replace('戊甲', '戊申')
            cells.append((int(n), g, m.group(2)))
    out, i = [], 0
    for w in widths:
        rows = [cells[i + r * w: i + (r + 1) * w] for r in range(4)]
        i += 4 * w
        for j in range(w):
            col = [rows[r][j] for r in range(4)]
            gz = [c[1] for c in col]
            ny = [c[2] for c in col]
            bad = [g + n for g, n in zip(gz, ny) if n in '金木水火土' and NAYIN[g][-1] != n]
            out.append({'四柱': gz, '纳音印': ny, '段': [c[0] for c in col], '检': {'年月合遁': month_ok(gz[0], gz[1]), '日时合遁': hour_ok(gz[2], gz[3]), '纳音不合': bad}})
    assert i == len(cells), (a, i, len(cells))
    return out


FG = {'葬埋': grid(10030, 10101, [6, 6, 6]) + grid(10138, 10186, [6, 3]), '竖造': grid(10189, 10220, [4, 4])}
FG_AN = {
    '己酉癸丑丙申丙申': '年柱 docx「己酉木」：康熙本 PDF 208 作「巳（己）酉土」，与纳音大驿土合，据改作土；月柱两本同作癸丑，己年丑月按五虎遁为丁丑，两本同，无从核定',
    '辛酉丙申壬申辛亥': '年柱 docx「辛酉火」：康熙本 PDF 208 作「辛酉木」（石榴木），据改',
    '乙卯丁亥丁未庚戌': '葬埋表年柱 docx「乙卯木」：乙卯纳音大溪水，竖造表同课康熙本 PDF 208 作「乙卯水」，据改作水',
    '壬子壬子壬子庚子': '年、月柱 docx「壬子水」：康熙本 PDF 208 作「壬子木」（桑柘木），据改',
    '壬寅甲辰丁酉庚子': '月柱 docx「甲辰水」：康熙本 PDF 208 作「甲辰火」（覆灯火），据改',
    '乙未甲申丙申庚寅': '竖造表年柱 docx「乙未木」：康熙本 PDF 208 作「乙未金」（沙中金），据改',
    '庚寅壬午戊寅甲寅': '竖造表年柱 docx「庚寅水」：康熙本 PDF 208 作「庚寅木」（松柏木），据改',
    '次吉': '「次」「吉」不是纳音：原书注「以上不写纳音者次吉也，若能遇吉地亦出富贵」（上 10187），康熙本 PDF 208 同'}
fg_flags = [(k, c['四柱'], c['检']) for k, v in FG.items() for c in v if not (c['检']['年月合遁'] and c['检']['日时合遁']) or c['检']['纳音不合']]
assert len(FG['葬埋']) == 27 and len(FG['竖造']) == 8
assert sorted(''.join(f[1]) for f in fg_flags) == sorted(k for k in FG_AN if k != '次吉'), fg_flags
for k, v in FG.items():
    for c in v:
        c['an'] = FG_AN.get(''.join(c['四柱']), '')

zao = {'_source': SRC + '；卷五（段 8435–10261）、卷六（段 10262–11021）；对勘本：康熙六十年二思堂藏版（SSID-13600106）PDF 166–221',
       '_review': REVIEW, '_script': SCRIPT,
       '_note': '四柱按年、月、日、时；「纳音印」为原印纳音（或「次」「吉」），「注」为柱下小注（阴府、克山、贴身空、将军箭等）；检＝五虎遁、五鼠遁、纳音自检；an 为按语（改字依据）。',
       '十干生旺死墓': {g: changsheng(g) for g in GAN},
       '十干生旺死墓_note': '上 8507–8533「十干阳顺阴逆生旺死墓之图」：阳干顺行、阴干逆行；docx 图表 OCR 错行，按原文起例（甲亥、丙戊寅、庚巳、壬申；乙午、丁己酉、辛子、癸卯）推算录出；康熙本 PDF 169 图同',
       '地支藏干分数': CANGGAN, '地支藏干分数_note': CANGGAN_NOTE,
       '天干变动年月日时定局（十神）': ss_table, '十神_an': ss_an,
       '翰林集要课例': ke5, '富贵格定': FG, '富贵格定_an': FG_AN, '卷六经验课式': ke6}

# ============================================================ 又卷六 未来流年
YR = re.compile(r'太岁\s*(?:姓|生)?(.{1,2}?)名(.{1,2}?)\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])年\s*([^。]{0,60})')
MO = re.compile(r'(闰)?\s*(正|十一|十二|十-|卜一|二|三|四|五|六|七|八|九|十)月\s*(大|小)\s*[.．。、]?\s*([甲乙丙丁戊己庚辛壬癸巳申][子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥戊己])([子丑寅卯辰巳午未申酉戌亥戊己])')
GFIX = {'巳': '己', '申': '甲'}   # OCR：干位「巳」为己、「申」为甲
ZFIX = {'戊': '戌', '己': '巳'}   # 支位「戊」为戌、「己」为巳
JQ = '立春|雨水|惊蛰|春分|清明|谷雨|立夏|小满|芒种|夏至|小暑|大暑|立秋|处暑|白露|秋分|寒露|霜降|立冬|小雪|大雪|冬至|小寒|大寒'
DAY = '初[一二三四五六七八九十]|十[一二三四五六七八九]?|[廿甘什][一二三四五六七八九]?|二十|三十'
JE = re.compile(rf'({DAY})\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])?\s*(夜子|[子丑寅卯辰巳午未申酉戌亥])?\s*((?:[正初][一二三四]刻[一二三四五六七八九十]*分?)?)\s*[，,]?\s*({JQ})')
months, heads = [], []
for line in L[11025:11830]:
    n, t, x = line.split('\t', 2)
    if 'X' in t:
        continue
    x = NOISE.sub('', x.split(' [img:')[0])
    for m in YR.finditer(x):
        heads.append({'段': int(n), '太岁': m.group(1) + m.group(2), '年': m.group(3), '星宿': m.group(4).strip()})
    ms = list(MO.finditer(x))
    for i, m in enumerate(ms):
        seg = x[m.end(): ms[i + 1].start() if i + 1 < len(ms) else len(x)]
        mo = {'月': ('闰' if m.group(1) else '') + m.group(2).replace('十-', '十一').replace('卜一', '十一'), '大小': m.group(3),
              '朔': GFIX.get(m.group(4)[0], m.group(4)[0]) + m.group(4)[1], '十一日支': ZFIX.get(m.group(5), m.group(5)), '廿一日支': ZFIX.get(m.group(6), m.group(6)), '段': int(n),
              '节气': [{'日': {'廿': '二十', '十': '初十'}.get(j.group(1).replace('甘', '廿').replace('什', '廿'), j.group(1).replace('甘', '廿').replace('什', '廿')), '干支': j.group(2) or '', '时': j.group(3) or '', '刻': j.group(4), '名': j.group(5)}
                     for j in JE.finditer(seg)]}
        months.append(mo)
years = []
for mo in months:
    if mo['月'] == '正':
        years.append([])
    years[-1].append(mo)
assert len(years) == 60, len(years)
# 据同治补刻本（PDF 223、224、245）补正 docx：缺行、错行、缺年头
KX_LN = {
    ('乙丑', '六'): ({'月': '六', '大小': '小', '朔': '甲午', '十一日支': '辰', '廿一日支': '寅', '段': 0,
                    '节气': [{'日': '初一', '干支': '', '时': '卯', '刻': '', '名': '大暑'}, {'日': '十六', '干支': '', '时': '亥', '刻': '', '名': '立秋'}]},
                   'docx 缺六月一行（闰五月后径接七月）：据康熙（同治）本 PDF 223「六月小甲午辰寅初一卯大暑十六亥立秋」补'),
    ('戊辰', '三'): ({'月': '三', '大小': '大', '朔': '己酉', '十一日支': '未', '廿一日支': '巳', '段': 11084,
                    '节气': [{'日': '十二', '干支': '', '时': '戌', '刻': '', '名': '清明'}, {'日': '廿八', '干支': '', '时': '寅', '刻': '', '名': '谷雨'}]},
                   'docx 三月行误重二月「己卯丑亥十二未惊蛰廿八申春分」：据康熙（同治）本 PDF 224「三月大己酉未巳十二戌清明二十八寅谷雨」改'),
}
for (y, mname), (rec, an) in KX_LN.items():
    ms = years[JIAZI.index(y)]
    rec['an'] = [an]
    idx = [i for i, m in enumerate(ms) if m['月'] == mname]
    if idx:
        ms[idx[0]] = rec
    else:
        pos = [i for i, m in enumerate(ms) if m['月'] in ('七',)][0]
        ms.insert(pos, rec)
heads.append({'段': 0, '太岁': '程寅', '年': '己酉', '星宿': '参水星值年，氐宿管局……（据康熙〔同治〕本 PDF 245 补；docx 缺此年头）'})
HEAD_BY_YEAR = {h['年']: h for h in heads}
LN = []
for i, ms in enumerate(years):
    y = JIAZI[i]
    LN.append({'年': y, '公元': 1864 + i, '头': HEAD_BY_YEAR.get(y), '月': ms})
missing_heads = [r['年'] for r in LN if not r['头']]
# 朔→十一日支、廿一日支 本书自推（朔日干支 +10、+20）
for r in LN:
    for mo in r['月']:
        s = JIAZI.index(mo['朔'])
        mo['自推'] = {'十一日支': JIAZI[(s + 10) % 60][1], '廿一日支': JIAZI[(s + 20) % 60][1]}
        mo['自推不合'] = [k for k in ('十一日支', '廿一日支') if mo[k] != mo['自推'][k]]
        mo.setdefault('an', [])
        if mo['自推不合']:
            kx = '；戊辰年八至十一月康熙（同治）本 PDF 224 正作' + mo['自推']['十一日支'] + mo['自推']['廿一日支'] if r['年'] == '戊辰' else ''
            mo['an'].append('十一、廿一日支 docx 作' + mo['十一日支'] + mo['廿一日支'] + '，与本月朔日干支不合（朔＋10、＋20 日），据本书朔日推改作'
                            + mo['自推']['十一日支'] + mo['自推']['廿一日支'] + kx)
# 今推对照（node + lunar-javascript 1.7.7，apps/huangli 已装）
NODE = HERE / 'j05-09-liunian-check.cjs'
tmp = SCR.parent / 'j05-09' / 'ln-in.json'
tmp.parent.mkdir(parents=True, exist_ok=True)
tmp.write_text(json.dumps([[{k: m[k] for k in ('月', '大小', '朔', '十一日支', '廿一日支', '节气')} for m in r['月']] for r in LN], ensure_ascii=False), encoding='utf-8')
cmp = json.loads(subprocess.run(['node', str(NODE), str(tmp)], capture_output=True, text=True, encoding='utf-8', check=True).stdout)
for r, cy in zip(LN, cmp):
    for mo, cm in zip(r['月'], cy):
        mo['今推'] = cm
# 缺月（docx 漏行）：逐年查十二个月
EXP = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
ln_missing = {r['年']: [e for e in EXP if e not in [m['月'] for m in r['月']]] for r in LN}
ln_missing = {k: v for k, v in ln_missing.items() if v}
stat = {'月数': sum(len(r['月']) for r in LN), '朔合今推': 0, '大小合今推': 0, '节气日合今推': 0, '节气条数': 0, '自推不合': 0}
for r in LN:
    for m in r['月']:
        c = m['今推']
        stat['朔合今推'] += c.get('朔') == m['朔']
        stat['大小合今推'] += c.get('大小') == m['大小']
        stat['自推不合'] += bool(m['自推不合'])
        for j in m['节气']:
            stat['节气条数'] += 1
            stat['节气日合今推'] += c.get('节气', {}).get(j['名']) == j['日']
liunian = {'_source': SRC + '；又卷六 未来流年（段 11022–11830）；对勘本：同治间补刻本 PDF 222–252（PDF 222 题「当今同治三年甲子复系上元」）',
           '_review': REVIEW, '_script': SCRIPT,
           '_note': '同治三年（1864）甲子至癸亥（1923）六十年。每月：大小、朔日干支、十一日支、廿一日支、节气（日、干支〔首年才有〕、时辰、刻分、名）。'
                    '自推＝按本书朔日干支推十一、廿一日支；今推＝lunar-javascript 1.7.7（寿星天文历算法）按公历同年推得的朔、大小、节气所在日，供对照，不是改字依据。',
           '序': {'嘉靖四十三年甲子': '中元 虚星值年 虚宿主事', '天启四年甲子': '下元 奎星值年 氐宿主事', '康熙二十三年甲子': '上元 毕星值年 鬼宿主事',
                 '乾隆九年甲子': '中元 鬼星值年 奎宿主事', '嘉庆九年甲子': '下元 翼星值年 箕宿主事', '同治三年甲子': '上元（逐年开列）'},
           '统计': stat, 'docx缺年头': missing_heads, 'docx缺月': ln_missing, '年': LN}

# ============================================================ 奇门（卷七至卷九）
spec = importlib.util.spec_from_file_location('qm', HERE / 'j05-09-qimen.py')
qm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qm)
QJU = {  # 卷七 阳局起例（上 12146）、阴局起例（上 12200）：节气 → 上中下元局数
    '冬至': (1, 7, 4), '惊蛰': (1, 7, 4), '小寒': (2, 8, 5), '大寒': (3, 9, 6), '春分': (3, 9, 6), '芒种': (6, 3, 9), '谷雨': (5, 2, 8), '小满': (5, 2, 8),
    '立春': (8, 5, 2), '清明': (4, 1, 7), '立夏': (4, 1, 7), '雨水': (9, 6, 3),
    '夏至': (9, 3, 6), '白露': (9, 3, 6), '小暑': (8, 2, 5), '大暑': (7, 1, 4), '秋分': (7, 1, 4), '立秋': (2, 5, 8), '霜降': (5, 8, 2), '小雪': (5, 8, 2),
    '大雪': (4, 7, 1), '处暑': (1, 4, 7), '立冬': (6, 9, 3), '寒露': (6, 9, 3)}
YANG = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种']
assert len(QJU) == 24
# 自检：每个阳遁局数恰被 8 个（节气,元）用到（24×3/9），阴遁同
for yang in (True, False):
    cnt = {k: 0 for k in range(1, 10)}
    for q, t in QJU.items():
        if (q in YANG) == yang:
            for v in t:
                cnt[v] += 1
    assert set(cnt.values()) == {4}, cnt
SANYUAN = {'上元': '甲子 己卯 甲午 己酉 起（甲己遇子午卯酉）', '中元': '己巳 甲申 己亥 甲寅 起（甲己遇寅申巳亥）', '下元': '甲戌 己丑 甲辰 己未 起（甲己遇辰戌丑未）'}
QM_GE = {}
for n in range(14762, 14839):   # 卷九 格局表（逐条一段）
    x = para(n).strip()
    for item in re.split(r'(?=•)', x):
        item = item.strip()
        m = re.match(r'^[•。O○o]\s*(.+?)[（(](.+?)[)）][，,]?(.*)$', item) or re.match(r'^[•。O○o]\s*([^，,:：（]{2,6})[，,:：](.*)$', item)
        if m:
            nm, ab, df = (m.group(1), m.group(2), m.group(3)) if m.re.groups == 3 else (m.group(1), '', m.group(2))
            QM_GE[nm] = {'简称': ab, '定义': df.rstrip('。'), '段': n, '吉凶': '凶' if item.startswith('•') else '吉'}
assert len(QM_GE) >= 45, len(QM_GE)
rows = qm.table()
assert len(rows) == 1080
# 自检 1：卷八 可辨读的三行（阳一局 甲子、乙丑、丙寅时）
R1 = {r['时']: r for r in rows if r['遁'] == '阳' and r['局'] == 1}
assert (R1['乙丑']['直使宫'], R1['乙丑']['直符宫'], R1['丙寅']['直使宫'], R1['丙寅']['直符宫']) == (2, 9, 3, 8)
assert R1['乙丑']['行'] == '杜乙景己死丁惊癸开戊休丙生庚伤辛'      # 上 12388「杜乙…死丁惊癸开戊…休丙…生庚…伤辛」
assert R1['丙寅']['八宫']['艮']['门'] == '开' and '龙返首' in R1['丙寅']['格'].get('艮', [])  # 上 12392 例：艮山阳一局丙寅时开门、丙奇临艮龙返首
# 自检 2：卷八、卷九 OCR 乱码段中残存的「门干门干…」串（≥3 对相连）是否出现在推算的某时某局行内（按宫环循环比）
lines = {r['行'] for r in rows}
ring2 = [l + l for l in lines]
frag_hit = frag_all = 0
frag_miss = []
def subseq(sq, line):   # 残行（OCR 漏对）按宫环次序是推算行的子序列
    prs = [line[i:i + 2] for i in range(0, 16, 2)]
    if sq[0][1] not in prs:
        return False
    k = prs.index(sq[0][1])
    rot = prs[k:] + prs[:k]
    it = iter(rot)
    return all(any(pr == y for y in it) for _, pr in sq)


PAIR = re.compile(r'[休生伤杜景死惊开][甲乙丙丁戊己庚辛壬癸]')
for n in range(12384, 17445):
    x = para(n)
    ps = [(m.start(), m.group(0)) for m in PAIR.finditer(x)]
    seqs, cur = [], []
    for pos, pr in ps:                       # 两对之间夹 ≤3 个乱码字仍算相连
        if cur and pos - cur[-1][0] > 5:
            seqs.append(cur); cur = []
        cur.append((pos, pr))
    if cur:
        seqs.append(cur)
    for sq in seqs:
        if len(sq) < 3:
            continue
        s = ''.join(pr for _, pr in sq)
        if len(set(pr[0] for _, pr in sq)) < len(sq):   # 门重复＝跨行拼接，不算
            continue
        frag_all += 1
        if any(subseq(sq, l) for l in lines):
            frag_hit += 1
        else:
            frag_miss.append((n, s))
# 自检 3：页眉（节气＋元，OCR 常整串倒读）→ 局数：节气名后跟的「上中下」管其前各节气
JQS = sorted(QJU, key=len, reverse=True)


def head_parse(x):
    toks, i = [], 0
    while i < len(x):
        for q in JQS:
            if x.startswith(q, i):
                toks.append(q); i += len(q); break
        else:
            if x[i] in '上中下':
                toks.append(x[i])
            i += 1
    res, pend = set(), []
    for t in toks:
        if t in '上中下':
            for q in pend:
                res.add((q, QJU[q]['上中下'.index(t)]))
            pend = []
        else:
            pend.append(t)
    return res


PAGE_HEAD = []
for n in range(12384, 17445):
    x = re.sub(r'[\s,，.、_一]', '', para(n)).replace('套', '寒').replace('著', '暑').replace('及', '至')
    if 6 <= len(x) <= 18 and re.fullmatch(r'[上中下冬夏至小大寒暑立春秋雨水惊蛰分清明谷满芒种白露处霜降雪]+', x):
        best = None
        for cand in (x, x[::-1]):
            r = head_parse(cand)
            if r and (best is None or len({v for _, v in r}) < len({v for _, v in best})):
                best = r
        if best:
            ju = sorted({v for _, v in best})
            dun = {('阳' if q in YANG else '阴') for q, _ in best}
            PAGE_HEAD.append({'段': n, '原': para(n).strip(), '节气元': sorted(q for q, _ in best), '局': ju, '遁': '、'.join(sorted(dun))})
head_ok = sum(1 for h in PAGE_HEAD if len(h['局']) == 1 and len(h['遁']) == 1)
qimen = {'_source': SRC + '；卷七（段 11831–12366）、卷八（12367–14757）、卷九（14758–17746）',
         '_review': REVIEW, '_script': SCRIPT,
         '_note': ('卷八、卷九「阳遁／阴遁五百四十局」是 54 幅整页图（上 12393 编者注、14698、17384），OCR 几乎全为乱码，原书逐时注语无从辨读；'
                   '此处按本书卷七、卷八起例推算复原转盘一千八十局（每局 60 时：直符、直使、直符宫、直使宫、八宫门／天盘干／地盘干／星／八神，及按卷九格局表能逐宫判定的格）。'
                   '「行」= 自坎起依坎艮震巽离坤兑乾列「门＋天盘干」，与卷八可辨读残行同式。须日干的格（伏干、飞干、五不遇、日格、悖格〔日〕）不列。康熙本只到卷七，不含卷八、卷九。'),
         '阳局起例': {q: QJU[q] for q in YANG}, '阴局起例': {q: v for q, v in QJU.items() if q not in YANG}, '三元分局': SANYUAN,
         '九星八门配宫': {qm.GUA[p]: {'星': '天' + qm.STAR[p], '门': qm.DOOR.get(p, '（寄坤死门）') + ('门' if p != 5 else '')} for p in range(1, 10)},
         '六仪': {'甲子': '戊', '甲戌': '己', '甲申': '庚', '甲午': '辛', '甲辰': '壬', '甲寅': '癸'}, '三奇': {'乙': '日奇', '丙': '月奇', '丁': '星奇'},
         '五不遇时': {'甲': '庚午', '乙': '辛巳', '丙': '壬辰', '丁': '癸卯', '戊': '甲寅', '己': '乙丑', '庚': '丙子', '辛': '丁酉', '壬': '戊申', '癸': '己未'},
         '卷九格局表': QM_GE,
         '自检': {'残行串数': frag_all, '与推算吻合': frag_hit, '未吻合样例': frag_miss[:20], '页眉识出': len(PAGE_HEAD), '页眉局数唯一': head_ok, '页眉': PAGE_HEAD},
         '一千八十局': rows}


# ============================================================ 写出
apply_kx(zao)
dump('B011-j05-09-zaoming', zao, zao_txt(zao))

t = [f'# B011 又卷六 未来流年（{liunian["_source"]}）', f'# {REVIEW}；机读版 B011-j05-09-liunian.json；生成脚本 {SCRIPT}',
     f'# 统计：{stat}；docx 缺年头 {missing_heads}；docx 缺月 {ln_missing}', '']
for r in LN:
    h = r['头'] or {}
    t.append(f'## {r["年"]}年（{r["公元"]}） 太岁{h.get("太岁", "（docx 缺年头）")} {h.get("星宿", "")}')
    for m in r['月']:
        jq = '，'.join(f'{j["日"]}{j["干支"]}{j["时"]}{j["刻"]}{j["名"]}' for j in m['节气'])
        c = m['今推']
        diff = []
        if c.get('朔') and c['朔'] != m['朔']:
            diff.append(f'今推朔{c["朔"]}')
        if c.get('大小') and c['大小'] != m['大小']:
            diff.append(f'今推{c["大小"]}')
        for j in m['节气']:
            d = c.get('节气', {}).get(j['名'])
            if d != j['日']:
                diff.append(f'今推{j["名"]}{d or "不在本月"}')
        if m['自推不合']:
            diff.append('十一廿一日支自推当作' + m['自推']['十一日支'] + m['自推']['廿一日支'])
        t.append(f'  {m["月"]}月{m["大小"]} {m["朔"]}{m["十一日支"]}{m["廿一日支"]} {jq}' + (f'　〔{"；".join(diff)}〕' if diff else ''))
dump('B011-j05-09-liunian', liunian, t)

t = [f'# B011 卷七至卷九 奇门（{qimen["_source"]}）', f'# {REVIEW}；机读版 B011-j05-09-qimen.json；生成脚本 {SCRIPT}', '# ' + qimen['_note'], '',
     '## 阳局起例（上中下元）'] + [f'  {q}：{v}' for q, v in qimen['阳局起例'].items()] + ['## 阴局起例'] + [f'  {q}：{v}' for q, v in qimen['阴局起例'].items()]
t += ['## 三元分局'] + [f'  {k}：{v}' for k, v in SANYUAN.items()] + ['## 卷九格局表'] + [f'  {k}（{v["简称"]}，{v["吉凶"]}）：{v["定义"]}［{v["段"]}］' for k, v in QM_GE.items()]
t += [f'## 自检：残行串 {frag_all}，与推算吻合 {frag_hit}；页眉识出 {len(PAGE_HEAD)}，局数唯一 {head_ok}', '',
      '## 一千八十局（时｜直符 直使｜符宫 使宫｜坎艮震巽离坤兑乾 门天盘干｜盘格｜宫格）']
cur = None
for r in rows:
    if (r['遁'], r['局']) != cur:
        cur = (r['遁'], r['局'])
        t.append(f'### {r["遁"]}遁{r["局"]}局')
    g = '；'.join(f'{k}{"、".join(v)}' for k, v in r['格'].items())
    t.append(f'  {r["时"]}｜{r["直符"]} {r["直使"]}｜{r["直符宫"]} {r["直使宫"]}｜{r["行"]}｜{"、".join(r["盘格"])}｜{g}')
dump('B011-j05-09-qimen', qimen, t)

print('课例 卷五', len(ke5), '卷六', len(ke6), '富贵格定', {k: len(v) for k, v in FG.items()}, '十神改', len(ss_an))
print('流年', stat, '缺年头', missing_heads, '缺月', ln_missing)
print('奇门 1080 局；格局表', len(QM_GE), '；残行串', frag_all, '吻合', frag_hit, '；页眉', len(PAGE_HEAD), '唯一', head_ok)
