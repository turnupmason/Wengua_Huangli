# B014 胡晖《精订选择求真》段 j910：卷九、卷十（年月神煞）书页 388–481（PDF 195R–241L）逐格录文 → 机读表 + 自检。
# 运行（仓库根目录）：python3 -X utf8 -P -E "docs/sources/scripts/B014-选择求真/build_j910.py"
# 输出（docs/sources/data/）：
#   B014-j910-nianshen.json/.txt  年支神煞诸表（太岁岁破、岁刑六害、三煞伏兵大祸、炙退、官符、罗睺、大煞、独火、大将军、太阴丧吊、黄幡豹尾、病符死符、飞廉、奏书博士、蚕官蚕命、还宫还位）
#   B014-j910-niangan.json/.txt   年干神煞诸表（戊己都天、阴府旧例与协纪改正、年剋山家、天地金神、浮天空亡、破败五鬼）
#   B014-j910-feigong.json/.txt   月家飞宫诸表（月家阴府、月剋山家、飞天官符、飞地官符、飞大煞、丙丁独火、小月建、大月建）
#   B014-j910-yuejia.json/.txt    月家神煞（月建月破月刑月害、月厌地火五鬼厌对六仪、火星日）
#   B014-j910-guke.json/.txt      卷九、卷十古课四柱
# 录文：AI 看图逐格录入（整页 0.6 倍、半页 1.5 倍，表格与疑字 1.2–3 倍裁图复看）；竹林书局本 z141L–z175 逐条对勘。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 原印录入；能推的格按推法复算，不合的记 printed／an 并进 books/B014/yiwu-j910.md，不改原值。自检失败即 assert 中止。
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')

ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
KAISHAN = json.loads((ROOT / 'apps/huangli/server/data/B007-kaishan.json').read_text(encoding='utf-8'))['years']
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
BOOK = '胡晖《精订选择求真》（武陵版；台账 B014）'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
NAYIN = ('海中金 炉中火 大林木 路旁土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 泉中水 屋上土 霹雳火 松柏木 长流水 '
         '砂中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水').split()
ny = lambda gz: NAYIN[JIAZI.index(gz) // 2][-1]
WXN = '木火土金水'
KE = {a: WXN[(WXN.index(a) + 2) % 5] for a in WXN}
RING24 = '子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'
MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
MZHI = '寅卯辰巳午未申酉戌亥子丑'
GONG = '中乾兑艮离坎坤震巽'                          # 九宫顺飞：中→乾→兑→艮→离→坎→坤→震→巽
LUOSHU = dict(zip('坎坤震巽中乾兑艮离', range(1, 10)))  # 洛书数
NUM2G = {v: k for k, v in LUOSHU.items()}
SAN = dict(zip('乾兑艮离坎坤震巽', ['戌乾亥', '庚兑辛', '丑艮寅', '丙离丁', '壬坎癸', '未坤申', '甲震乙', '辰巽巳']))
HOME = dict(zip(ZHI, '坎艮艮震巽巽离坤坤兑乾乾'))   # 支所在后天宫
SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑']
san_of = lambda z: next(s for s in SANHE if z in s)
log = []
zi = lambda z, k: ZHI[(ZHI.index(z) + k) % 12]


def wuhu(yg, mz):  # 五虎遁：年干 → 某月建之月干支
    start = {'甲': 2, '己': 2, '乙': 4, '庚': 4, '丙': 6, '辛': 6, '丁': 8, '壬': 8, '戊': 0, '癸': 0}[yg]
    return GAN[(start + (ZHI.index(mz) - 2) % 12) % 10] + mz


def wushu(dg, hz):  # 五鼠遁：日干 → 某时之时干支
    start = {'甲': 0, '己': 0, '乙': 2, '庚': 2, '丙': 4, '辛': 4, '丁': 6, '壬': 6, '戊': 8, '癸': 8}[dg]
    return GAN[(start + ZHI.index(hz)) % 10] + hz


def fly_zhi(center, target):  # 地支入中宫顺飞（十二支序）
    return GONG[(ZHI.index(target) - ZHI.index(center)) % 12 % 9]


def fly_gz(center, target):  # 干支入中宫顺遁（六十甲子序）
    return GONG[(JIAZI.index(target) - JIAZI.index(center)) % 60 % 9]


def fly_gan(center, target):  # 天干入中宫顺遁（十干序；丙丁独火）
    return GONG[(GAN.index(target) - GAN.index(center)) % 10 % 9]


# 八卦三爻（初、中、上；1 阳）
GUA = {'乾': '111', '兑': '110', '离': '101', '震': '100', '巽': '011', '坎': '010', '艮': '001', '坤': '000'}
BIT2G = {v: k for k, v in GUA.items()}
flip = lambda g, i: BIT2G[GUA[g][:i] + str(1 - int(GUA[g][i])) + GUA[g][i + 1:]]
DUI = dict(zip('乾巽坤艮坎离震兑', '巽乾艮坤离坎兑震'))       # 后天对宫
NAGUA24 = dict(zip(GAN, '乾坤艮兑坎离震巽离坎'))             # 二十四山纳卦（壬入离、癸入坎；戊己以坎离为本宫）
GUAGAN24 = dict(zip('乾坤艮兑震巽离坎', '甲乙丙丁庚辛壬癸'))   # 卦在二十四山所统之干
NAJIA = {'乾': '甲壬', '坤': '乙癸', '艮': '丙', '兑': '丁', '坎': '戊', '离': '己', '震': '庚', '巽': '辛'}  # 京房纳甲
HUAQI = dict(zip(GAN, '土金水木火土金水木火'))  # 十干化气
KEHUA = {'土': '丙辛', '金': '丁壬', '水': '戊癸', '木': '甲己', '火': '乙庚'}   # 化气所剋之化气 → 其两干


def S(s): return list(s)
def P(s): return s.split('、')
def T(pages, data, **kw): return {'pages': pages, **kw, 'data': data}


def by(keys, vals):
    assert len(keys) == len(vals), (keys, vals)
    return dict(zip(keys, vals))


Y = list(ZHI)
M = [m + '月' for m in MONTHS]


def dump(name, title, tables, note):
    obj = {'_source': f'{BOOK}，{title}', '_review': REVIEW, '_note': note, 'tables': tables}
    (DATA / f'{name}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')
    lines = [f'# {BOOK} {title}', f'# {REVIEW}', f'# {note}', '']
    for k, v in tables.items():
        lines.append(f'## {k}（{v["pages"]}）')
        for kk in v:
            if kk not in ('pages', 'data'):
                lines.append(f'# {kk}: {v[kk] if isinstance(v[kk], str) else json.dumps(v[kk], ensure_ascii=False)}')
        d = v['data']
        if isinstance(d, dict):
            for a, b in d.items():
                lines.append(f'{a} | ' + (b if isinstance(b, str) else json.dumps(b, ensure_ascii=False)))
        elif isinstance(d, list):
            for b in d:
                lines.append(b if isinstance(b, str) else json.dumps(b, ensure_ascii=False))
        else:
            lines.append(str(d))
        lines.append('')
    (DATA / f'{name}.txt').write_text('\n'.join(lines), encoding='utf-8')
    cells = sum(cnt(v['data']) for v in tables.values())
    log.append(f'{name}: {len(tables)} 表 {cells} 格')
    return len(tables), cells


def cnt(d):
    if isinstance(d, dict): return sum(cnt(v) for v in d.values())
    if isinstance(d, list): return sum(cnt(v) for v in d)
    return 1


# =====================================================================  年支神煞（B014-j910-nianshen）
N = {}
N['太岁 岁破（大耗）'] = T('书页 393、396（PDF 197L、199R）', {'太岁': by(Y, S('子丑寅卯辰巳午未申酉戌亥')), '岁破': by(Y, S('午未申酉戌亥子丑寅卯辰巳'))},
                      an='大耗与岁破同位（396「与岁破同」）')
N['岁刑 六害'] = T('书页 398（PDF 200R）', {'岁刑': by(Y, S('卯戌巳子辰申午丑寅酉未亥')), '六害': by(Y, S('未午巳辰卯寅丑子亥戌酉申'))})
N['三煞 伏兵 大祸'] = T('书页 401（PDF 201L）', {'劫煞': by(Y, S('巳寅亥申' * 3)), '灾煞': by(Y, S('午卯子酉' * 3)), '岁煞': by(Y, S('未辰丑戌' * 3)),
                                          '伏兵': by(Y, S('丙甲壬庚' * 3)), '大祸': by(Y, S('丁乙癸辛' * 3))})
N['炙退'] = T('书页 425（PDF 213L）', by(Y, S('卯子酉午' * 3)), an='三合死方')
N['天官符'] = T('书页 427（PDF 214L）', by(Y, S('亥申巳寅' * 3)), an='三合临官；标题下注「官同位」',
               printed={'行名': '天官府（竹林 z155L 作「天官符」，据改）'})
N['地官符'] = T('书页 429（PDF 215L）', by(Y, S('辰巳午未申酉戌亥子丑寅卯')), an='太岁前五辰（连本位数），从太岁起建顺数至定字')
N['巡山罗睺'] = T('书页 438（PDF 220R）', by(Y, S('癸艮甲乙巽丙丁坤庚辛乾壬')), an='太岁前一位（二十四山）')
N['大煞（打头火、金匮）'] = T('书页 440（PDF 221R）', by(Y, S('子酉午卯' * 3)), an='三合帝旺')
N['年独火'] = T('书页 445（PDF 223L）', by(Y, S('艮震震坎巽巽兑离离坤乾乾')), an='太岁对宫卦下爻变（447）')
N['大将军'] = T('书页 453（PDF 227L）', by(Y, S('酉酉子子子卯卯卯午午午酉')), an='李鼎祚：孟岁胜光（午）、仲岁小吉（未）、季岁传送（申）加岁支，顺数逢天罡（辰）')
N['大将军还位定局'] = T('书页 456（PDF 229R）', {'卯': '十月还震宫', '午': '正月还离宫', '酉': '六月还兑宫', '子': '六月还坎宫'},
                     an='按本书「月建入中宫顺遁」推，午另有七月、酉与子另有十二月也到本宫，原表只列一月（竹林 z166R 同）')
N['太阴吊客同位 丧门 白虎'] = T('书页 456（PDF 229R）；竹林 z166R', {'太阴吊客': by(Y, S('戌亥子丑寅卯辰巳午未申酉')), '丧门': by(Y, S('寅卯辰巳午未申酉戌亥子丑')),
                                                         '白虎': by(Y, S('申酉戌亥子丑寅卯辰巳午未'))})
N['黄幡 豹尾'] = T('书页 460（PDF 231R）', {'黄幡': by(Y, S('辰丑戌未' * 3)), '豹尾': by(Y, S('戌未辰丑' * 3))})
N['病符 死符小耗'] = T('书页 462（PDF 232R）', {'病符': by(Y, S('亥子丑寅卯辰巳午未申酉戌')), '死符小耗': by(Y, S('巳午未申酉戌亥子丑寅卯辰'))})
N['飞廉'] = T('书页 464（PDF 233R）', by(Y, S('申酉戌巳午未寅卯辰亥子丑')))
N['奏书 博士 力士 蚕室'] = T('书页 466（PDF 234R）；竹林 z169L', {'奏书': by(Y, S('乾乾艮艮艮巽巽巽坤坤坤乾')), '博士': by(Y, S('巽巽坤坤坤乾乾乾艮艮艮巽')),
                                                       '力士': by(Y, S('艮艮巽巽巽坤坤坤乾乾乾艮')), '蚕室': by(Y, S('坤坤乾乾乾艮艮艮巽巽巽坤'))})
N['蚕官 蚕命'] = T('书页 469（PDF 235L）', {'蚕官': by(Y, S('未未戌戌戌丑丑丑辰辰辰未')), '蚕命': by(Y, S('申申亥亥亥寅寅寅巳巳巳申'))})
N['天官符还宫定局'] = T('书页 434（PDF 218R）', {'申子辰年': '亥，九月还乾宫', '巳酉丑年': '申，正月还坤宫', '寅午戌年': '巳，八月还巽宫', '亥卯未年': '寅，十月还艮宫'},
                     an='按本书飞宫法，申子辰年十二月丑建入中，亥亦到乾，还宫实有九月、十二月两个月；原表只列一月（竹林 z158R 同）')
N['地官符还宫定局'] = T('书页 434–435（PDF 218R–218L）', {'子年': '辰，七月还巽宫', '丑年': '巳，八月还巽宫', '寅年': '午，正月还离宫', '卯年': '未，十二月还坤宫',
                                                   '辰年': '申，正月还坤宫', '巳年': '酉，六月还兑宫', '午年': '戌，八月还乾宫', '未年': '亥，九月还乾宫',
                                                   '申年': '子，六月还坎宫', '酉年': '丑，九月还艮宫', '戌年': '寅，十月还艮宫', '亥年': '卯，七月还震宫'},
                     an='巳年九月、午年十一月、未年十二月也还本宫，原表只列一月（竹林 z158R 同）')

nz = {k: v['data'] for k, v in N.items()}
for i, z in enumerate(ZHI):
    sh = san_of(z)
    assert nz['太岁 岁破（大耗）']['岁破'][z] == zi(z, 6)
    assert nz['岁刑 六害']['六害'][z] == ZHI[(7 - i) % 12]                                   # 子丑合 → 六害＝六合之冲（子害未）
    assert nz['三煞 伏兵 大祸']['劫煞'][z] == zi(sh[0], -3) and nz['三煞 伏兵 大祸']['灾煞'][z] == zi(sh[1], 6) and nz['三煞 伏兵 大祸']['岁煞'][z] == zi(sh[2], 3)
    wang = sh[1]
    assert nz['炙退'][z] == zi(wang, 3)                                                       # 帝旺后三辰＝死
    assert nz['天官符'][z] == zi(wang, -1)                                                     # 临官
    assert nz['地官符'][z] == zi(z, 4)
    assert nz['巡山罗睺'][z] == RING24[(RING24.index(z) + 1) % 24]
    assert nz['大煞（打头火、金匮）'][z] == wang
    assert nz['年独火'][z] == flip(DUI[HOME[z]], 0)
    # 李鼎祚：孟（寅申巳亥）胜光午、仲（子午卯酉）小吉未、季（辰戌丑未）传送申加岁支，顺数至天罡辰
    jia = '午' if z in '寅申巳亥' else '未' if z in '子午卯酉' else '申'
    assert nz['大将军'][z] == ZHI[(i + ZHI.index('辰') - ZHI.index(jia)) % 12], z
    assert nz['太阴吊客同位 丧门 白虎']['太阴吊客'][z] == zi(z, -2) and nz['太阴吊客同位 丧门 白虎']['丧门'][z] == zi(z, 2) and nz['太阴吊客同位 丧门 白虎']['白虎'][z] == zi(z, 8)
    assert nz['黄幡 豹尾']['黄幡'][z] == sh[2] and nz['黄幡 豹尾']['豹尾'][z] == zi(sh[2], 6)
    assert nz['病符 死符小耗']['病符'][z] == zi(z, -1) and nz['病符 死符小耗']['死符小耗'][z] == zi(z, 5)
    # 飞廉：神杀互见——子丑寅午未申年即白虎，卯辰巳酉戌亥年即丧门（466 利用）
    assert nz['飞廉'][z] == (zi(z, 8) if z in '子丑寅午未申' else zi(z, 2))
    # 黄幡豹尾互见（461）：子午卯酉＝官符（地官符）吊客，寅申巳亥＝白虎丧门，辰戌丑未＝太岁岁破
    hb = nz['黄幡 豹尾']
    if z in '子午卯酉': assert (hb['黄幡'][z], hb['豹尾'][z]) == (nz['地官符'][z], zi(z, -2))
    if z in '寅申巳亥': assert (hb['黄幡'][z], hb['豹尾'][z]) == (zi(z, 8), zi(z, 2))
    if z in '辰戌丑未': assert (hb['黄幡'][z], hb['豹尾'][z]) == (z, zi(z, 6))
    # 四维：力士在太岁前维，奏书在后维；博士、蚕室各冲之
    p = RING24.index(z)
    qian = next(RING24[(p + k) % 24] for k in range(1, 24) if RING24[(p + k) % 24] in '乾坤艮巽')
    hou = next(RING24[(p - k) % 24] for k in range(1, 24) if RING24[(p - k) % 24] in '乾坤艮巽')
    zb = nz['奏书 博士 力士 蚕室']
    assert zb['力士'][z] == qian and zb['奏书'][z] == hou and zb['博士'][z] == DUI[hou] and zb['蚕室'][z] == DUI[qian], z
    if z in '辰戌丑未': assert zb['力士'][z] == nz['巡山罗睺'][z]                                 # 468：辰戌丑未年力士与罗睺同位
    fang = '北' if z in '亥子丑' else '东' if z in '寅卯辰' else '南' if z in '巳午未' else '西'
    assert nz['蚕官 蚕命']['蚕官'][z] == {'东': '戌', '南': '丑', '西': '辰', '北': '未'}[fang]     # 黎干：木养戌、火养丑、金养辰、水养未
    assert nz['蚕官 蚕命']['蚕命'][z] == {'东': '亥', '南': '寅', '西': '巳', '北': '申'}[fang]
    k = KAISHAN[next(g for g in JIAZI if g[1] == z)]
    assert k['岁破'] == nz['太岁 岁破（大耗）']['岁破'][z] and k['三煞'] == nz['三煞 伏兵 大祸']['劫煞'][z] + nz['三煞 伏兵 大祸']['灾煞'][z] + nz['三煞 伏兵 大祸']['岁煞'][z]
# 435：寅申巳亥年地官符与打头火同宫；酉年天官符（申）与年独火（坤）同宫
assert [z for z in ZHI if nz['地官符'][z] == nz['大煞（打头火、金匮）'][z]] == list('寅巳申亥')
assert HOME[nz['天官符']['酉']] == nz['年独火']['酉'] == '坤'
# 还宫：月建入中宫顺飞，神煞所在支飞回本宫的月份
def huangong(target):
    return [MONTHS[i] for i, mz in enumerate(MZHI) if fly_zhi(mz, target) == HOME[target]]
assert huangong('亥') == ['九', '十二'] and huangong('申') == ['正'] and huangong('巳') == ['八'] and huangong('寅') == ['十']
dgf = {z: huangong(zi(z, 4)) for z in ZHI}
for z, v in N['地官符还宫定局']['data'].items():
    assert v.split('，')[1].split('月')[0] == dgf[z[0]][0], z
assert {z: m for z, m in dgf.items() if len(m) > 1} == {'巳': ['六', '九'], '午': ['八', '十一'], '未': ['九', '十二']}
# 大将军还位：岁内月建干支入中宫顺遁（六十甲子），大将军所在支的干支到本宫
# 原表各列一月；按同一推法午另有七月、酉与子另有十二月也到本宫（月干支与大将军干支相差 -2、-4，六十甲子取模后同宫）
for dj, mon in (('卯', ['十']), ('午', ['正', '七']), ('酉', ['六', '十二']), ('子', ['六', '十二'])):
    for yg in GAN:
        hit = [MONTHS[i] for i, mz in enumerate(MZHI) if fly_gz(wuhu(yg, mz), wuhu(yg, dj)) == HOME[dj]]
        assert hit == mon, (dj, yg, hit)
log.append('年支诸表：19 表逐格按推法复算全合；岁破、三煞与 B007 协纪年表合；神煞互见（黄幡豹尾、飞廉、力士罗睺、地官符打头火）合；按本书飞宫法，天官符申子辰年、地官符巳午未年、大将军午酉子各多一个还位月，原表只列一月')

# =====================================================================  年干神煞（B014-j910-niangan）
G5 = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸']
NG = {}
NG['戊己都天 夹煞都天'] = T('书页 407（PDF 204L）', {'戊都天': by(G5, P('辰、寅子、戌、申、午')), '己都天': by(G5, P('巳、卯丑、亥、酉、未')), '夹煞都天': by(G5, P('巽、甲、乾、庚、丁'))},
                        printed={'夹煞都天 乙庚': '只列「甲」；戊子己丑之间的「癸」未列（竹林 z148L 同）'}, an='原表十干两两重出（甲己同列），此按化合五组录')
NG['阴府旧例'] = T('书页 410（PDF 206R）', {'正阴府': by(G5, P('艮巽、兑乾、坤坎、离、震')), '傍阴府': by(G5, P('丙辛、甲丁巳丑、乙癸辰申、壬寅戌、庚亥未'))},
                  an='通书旧例：丁壬年有离无乾、戊癸年有震无坤（411 辟其遗漏）')
NG['阴府（依协纪改正）'] = T('书页 412（PDF 207R）', {'正阴府': by(G5, P('艮巽、兑乾、坎坤、乾离、坤震')), '傍阴府': by(G5, P('丙辛、丁壬、戊癸、甲己、乙庚')),
                                                '阴府三合': by(G5, P('—、巳丑、申辰、寅戌、亥未'))})
YK = {'甲': ['水土山', '离壬丙乙', '乾亥兑丁'], '丙': ['乾亥兑丁', '震艮巳', '水土山'], '戊': ['乾亥兑丁（冬至后剋）', '离壬丙乙', '水土山'],
      '庚': ['乾亥兑丁', '离震丙乙', '壬艮巳'], '壬': ['亥乾兑丁', '乾亥兑丁（冬至后剋）', '水土山'],
      '乙': ['震艮巳', '乾亥兑丁（冬至后剋）', '水土山'], '丁': ['水土山', '离壬丙乙', '震艮巳'], '己': ['乾亥兑丁', '乾亥兑丁（冬至后剋）', '震艮巳'],
      '辛': ['水土山', '乾亥兑丁（冬至后剋）', '离壬丙乙'], '癸': ['水土山', '乾亥兑丁', '震艮巳']}
NG['年剋山家'] = T('书页 420（PDF 211R）', {g: by(['子午年', '寅申年', '辰戌年'] if GAN.index(g) % 2 == 0 else ['丑未年', '卯酉年', '巳亥年'], YK[g]) for g in GAN},
                  printed={'庚 寅申年': '离震丙乙（当作离壬丙乙）', '庚 辰戌年': '壬艮巳（当作震艮巳）', '壬 子午年': '亥乾兑丁（四山次序颠倒，所指同）'},
                  an='竹林 z153R 庚行同误；协纪年表（B007）庚寅、庚申离壬丙乙，庚辰、庚戌震艮巳')
NG['天地金神'] = T('书页 435（PDF 218L）', {'天金神': by(G5, P('庚午辛未、庚辰辛巳、庚寅辛卯庚子辛丑、戊子辛亥、庚申辛酉')),
                                       '地金神': by(G5, P('壬申癸酉、庚辰辛巳、甲午乙未、壬寅癸卯、甲子乙丑'))},
                  printed={'天金神 丁壬': '戊子辛亥（当作庚戌辛亥；竹林 z158L 该格亦作「戊」）'}, an='天金神＝五虎遁遇庚辛干之月，地金神＝岁内纳音金之月（436 曹震圭、义例）')
NG['浮天空亡'] = T('书页 450（PDF 226R）', {'卦': by(list(GAN), S('离坎巽震坤乾兑艮乾坤')), '干': by(list(GAN), S('壬癸辛庚乙甲丁丙甲乙'))},
                  an='年干纳卦变中爻为破军（绝命），并其所统之干；戊己以坎离为本宫（451）')
NG['破败五鬼'] = T('书页 451（PDF 226L）', by(list(GAN), S('巽艮坤震离坎兑乾巽艮')), an='年干纳甲之卦的后天对冲（452 曹震圭）')

ng = {k: v['data'] for k, v in NG.items()}
for g5 in G5:
    a, b = g5
    # 戊己都天：五虎遁遇戊己之月支；夹煞＝两支之间的二十四山
    ds = [mz for mz in MZHI if wuhu(a, mz)[0] == '戊']
    assert ''.join(ds) == ng['戊己都天 夹煞都天']['戊都天'][g5] and ''.join(zi(z, 1) for z in ds) == ng['戊己都天 夹煞都天']['己都天'][g5]
    jia = [RING24[RING24.index(z) + 1] for z in ds]
    assert ng['戊己都天 夹煞都天']['夹煞都天'][g5] == jia[0], g5
    if g5 == '乙庚': assert jia == ['甲', '癸']
    # 协纪：年干化气所剋之化气两干，其纳甲之卦为正阴府
    two = KEHUA[HUAQI[a]]
    assert ng['阴府（依协纪改正）']['傍阴府'][g5] == two
    zheng = {gu for gu, gs in NAJIA.items() if set(gs) & set(two)}
    assert set(ng['阴府（依协纪改正）']['正阴府'][g5]) == zheng, g5
    for y in (a, b):
        for gz in JIAZI:
            if gz[0] == y: assert set(KAISHAN[gz]['阴府太岁']) == zheng, gz
    # 阴府三合：正阴府中坎离震兑之卦，取其四正支的三合另两支（甲己艮巽无四正卦）
    zz = [z for z in '子午卯酉' if HOME[z] in zheng]
    assert ng['阴府（依协纪改正）']['阴府三合'][g5] == (''.join(x for x in san_of(zz[0]) if x != zz[0]) if zz else '—'), g5
    # 天地金神
    ms = [wuhu(a, mz) for mz in MZHI]
    tian = ''.join(x for x in ms if x[0] in '庚辛')
    di = ''.join(x for x in ms if ny(x) == '金' and x[0] not in '庚辛') or ''.join(x for x in ms if ny(x) == '金')
    pt = ng['天地金神']['天金神'][g5]
    assert set(pt[i:i + 2] for i in range(0, len(pt), 2)) == set(tian[i:i + 2] for i in range(0, len(tian), 2)) or (g5 == '丁壬' and pt == '戊子辛亥' and tian == '庚戌辛亥'), g5
    pd = ng['天地金神']['地金神'][g5]
    assert set(pd[i:i + 2] for i in range(0, len(pd), 2)) == set(di[i:i + 2] for i in range(0, len(di), 2)), g5
for g in GAN:
    fu = flip(NAGUA24[g], 1)
    assert ng['浮天空亡']['卦'][g] == fu and ng['浮天空亡']['干'][g] == GUAGAN24[fu], g
    nj = next(gu for gu, gs in NAJIA.items() if g in gs)
    assert ng['破败五鬼'][g] == DUI[nj], g
# 堪舆经金神支（436）：天金神＋地金神所在支
KYJ = {'甲己': '午未申酉', '乙庚': '辰巳', '丙辛': '子丑寅卯', '丁壬': '寅卯戌亥', '戊癸': '申酉子丑'}
for g5, s in KYJ.items():
    want = set((ng['天地金神']['天金神'][g5].replace('戊子', '庚戌') + ng['天地金神']['地金神'][g5])[1::2])   # 丁壬天金神按改读
    assert set(s) == want - ({'午', '未'} if g5 == '丙辛' else set()), (g5, s, want)              # 丙辛原印缺午未
# 宗镜傍阴府（450 引）与浮天空亡（451 通书）表达方式不同，不另复算


def yun(yg, group):  # 墓龙变运：五虎遁（丑取寅前一位）遇各山墓支之干支纳音
    off = {'乾亥兑丁': -1, '水土山': 2, '震艮巳': 5, '离壬丙乙': 8}[group]
    return ny(JIAZI[(JIAZI.index(wuhu(yg, '寅')) + off) % 60])


GROUPS = ['乾亥兑丁', '水土山', '震艮巳', '离壬丙乙']
SHAN = {'乾亥兑丁': '乾亥兑丁', '水土山': '甲寅辰巽戌坎辛申丑癸坤庚未', '震艮巳': '震艮巳', '离壬丙乙': '离壬丙乙'}


def nianke(gz):
    hit = [gp for gp in GROUPS if KE[ny(gz)] == yun(gz[0], gp)]
    if hit: return hit[0], ''
    return '', next(gp for gp in GROUPS if KE[ny(gz)] == yun(GAN[(GAN.index(gz[0]) + 1) % 10], gp))   # 冬至后用次年之运


bad = []
for g in GAN:
    for col, v in NG['年剋山家']['data'][g].items():
        gz = g + col[0]
        main, dz = nianke(gz)
        got = main or dz + '（冬至后剋）'
        if sorted(v) != sorted(got): bad.append((g, col, v, got))
        for z in col[:2]:
            k = KAISHAN[g + z]
            assert k['年克山家'] == (SHAN[main] if main else '') and k['冬至后年克山家'] == (SHAN[dz] if dz else ''), (g + z, k)
assert bad == [('庚', '寅申年', '离震丙乙', '离壬丙乙'), ('庚', '辰戌年', '壬艮巳', '震艮巳')], bad
log.append('年干诸表：7 表；都天、夹煞、协纪阴府（并与 B007 阴府太岁 60 年合）、金神、浮天空亡、破败五鬼按推法复算；年剋山家按墓龙变运复算并与 B007 年克山家、冬至后年克山家 60 年逐年合，原印仅庚行两格不合')

# =====================================================================  月家飞宫（B014-j910-feigong）
FG = {}
YJYF = {'甲己': '坤坎 离乾 震坤 艮巽 兑乾 坎坤 乾离 坤震 巽艮 乾兑 坤坎 离乾', '乙庚': '震坤 艮巽 兑乾 坎坤 乾离 坤震 巽艮 乾兑 坤坎 离乾 震坤 艮巽',
        '丙辛': '兑乾 坎坤 乾离 坤震 巽艮 乾兑 坤坎 离乾 震坤 艮巽 兑乾 坎坤', '丁壬': '乾离 坤震 巽艮 乾兑 坤坎 离乾 震坤 艮巽 兑乾 坎坤 乾离 坤震',
        '戊癸': '巽艮 乾兑 坤坎 离乾 震坤 艮巽 兑乾 坎坤 乾离 坤震 巽艮 乾兑'}
FG['月家阴府'] = T('书页 419（PDF 210L）', {g5: by(M, v.split()) for g5, v in YJYF.items()}, an='月干（五虎遁）之正阴府（依协纪改正表）')
YKSJ = {'甲己': '乾亥兑丁 震艮巳山 — 水土山 乾亥兑丁 离壬丙乙', '乙庚': '乾亥兑丁 震艮巳山 离壬丙乙 — 乾亥兑丁 水土山',
        '丙辛': '— 乾亥兑丁 离壬丙乙 震艮巳山 — 水土山', '丁壬': '— 离壬丙乙 水土山 震艮巳山 — —', '戊癸': '震艮巳山 离壬丙乙 — 水土山 震艮巳山 —'}
M2 = ['正二月', '三四月', '五六月', '七八月', '九十月', '十一十二月']
FG['月剋山家'] = T('书页 421（PDF 211L）', {g5: by(M2, v.split()) for g5, v in YKSJ.items()}, an='每格管两个月（两月纳音同）；「—」为空格；竹林 z153R 同',
                  printed={'丁壬 十一十二月': '空格（壬子癸丑桑柘木剋丁壬年乾亥兑丁土运，当作「乾亥兑丁」）', '戊癸 十一十二月': '空格（甲子乙丑海中金剋戊癸年乾亥兑丁木运，当作「乾亥兑丁」）'})
FTGF = {'申子辰': '中巽震坤坎离艮兑乾中兑乾', '寅午戌': '艮兑乾中兑乾中巽震坤坎离', '巳酉丑': '坤坎离艮兑乾中兑乾中巽震', '亥卯未': '中兑乾中巽震坤坎离艮兑乾'}
FG['飞天官符'] = T('书页 431（PDF 216L）', {k: by(M, S(v)) for k, v in FTGF.items()}, an='每格原印宫名并该宫三山（如「辰巽巳」），此只录宫；三山与宫逐格相符')
FDGF = {'子': '兑乾中兑乾中巽震坤坎离艮', '寅': '离艮兑乾中兑乾中巽震坤坎', '辰': '坤坎离艮兑乾中兑乾中巽震', '午': '巽震坤坎离艮兑乾中兑乾中',
        '申': '乾中巽震坤坎离艮兑乾中兑', '戌': '中兑乾中巽震坤坎离艮兑乾', '丑': '艮兑乾中兑乾中巽震坤坎离', '卯': '坎离艮兑乾中兑乾中巽震坤',
        '巳': '震坤坎离艮兑乾中兑乾中巽', '未': '中巽震坤坎离艮兑乾中兑乾', '酉': '兑乾中巽震坤坎离艮兑乾中', '亥': '乾中兑乾中巽震坤坎离艮兑'}
FG['飞地官符'] = T('书页 433（PDF 217L）', {k + '年': by(M, S(v)) for k, v in FDGF.items()},
                  printed={'未年 正月至八月': '宫名不误；两旁所注三山整体上移一格（正月「中」旁注辰巳、二月「巽」旁注甲乙……八月「兑」旁注戌亥，九月「乾」无注）；竹林 z157L 同'})
FDS = {'申子辰（子在）': '乾中巽震坤坎离艮兑乾中兑', '寅午戌（午在）': '离艮兑乾中兑乾中巽震坤坎', '巳酉丑（酉在）': '震坤坎离艮兑乾中兑乾中巽', '亥卯未（卯在）': '乾中兑乾中巽震坤坎离艮兑'}
FG['飞大煞'] = T('书页 443（PDF 222L）', {k: by(M, S(v)) for k, v in FDS.items()})
BDDH = {'甲己': '乾中 中 中巽 巽震 震坤 坤坎 坎离 离艮 艮兑 兑乾 乾中 中', '乙庚': '中巽 巽震 震坤 坤坎 坎离 离艮 艮兑 兑乾 乾中 中 中巽 巽震',
        '丙辛': '震坤 坤坎 坎离 离艮 艮兑 兑乾 乾中 中 中巽 巽震 震坤 坤坎', '丁壬': '坎离 离艮 艮兑 兑乾 乾中 中 中巽 巽震 震坤 坤坎 坎离 离艮',
        '戊癸': '艮兑 兑乾 乾中 中 中巽 巽震 震坤 坤坎 坎离 离艮 艮兑 兑乾'}
FG['丙丁独火'] = T('书页 448（PDF 225R）', {g5: by(M, v.split()) for g5, v in BDDH.items()}, an='每格两字：上丁宫、下丙宫（表头注「丁丙」）；一字「中」即丁丙俱在中宫')
XYJ = {'六阳年（子寅辰午申戌）': '中乾兑艮离坎坤震巽中乾兑', '六阴年（丑卯巳未酉亥）': '离坎坤震巽中乾兑艮离坎坤'}
FG['小月建（小儿煞）'] = T('书页 471（PDF 236L）', {k: by(M, S(v)) for k, v in XYJ.items()})
DYJ = {'子午卯酉年': '艮兑乾中巽震坤坎离艮兑乾', '辰戌丑未年': '中巽震坤坎离艮兑乾中巽震', '寅申巳亥年': '坤坎离艮兑乾中巽震坤坎离'}
FG['大月建（依元经改正）'] = T('书页 472（PDF 237R）', {k: by(M, S(v)) for k, v in DYJ.items()}, an='474：子午卯酉正月艮八、辰戌丑未中五、寅申巳亥坤二，逐月逆转')

fg = {k: v['data'] for k, v in FG.items()}
STR = dict(zip('丙丁戊己庚辛壬癸甲乙', '坤坎 离乾 震坤 艮巽 兑乾 坎坤 乾离 坤震 巽艮 乾兑'.split()))
for g5 in G5:
    for i, mz in enumerate(MZHI):
        mg = wuhu(g5[0], mz)[0]
        cell = fg['月家阴府'][g5][M[i]]
        assert cell == STR[mg] and set(cell) == set(ng['阴府（依协纪改正）']['正阴府'][next(x for x in G5 if mg in x)]), (g5, M[i])
        # 丙丁独火：月建干支入中宫，十干顺遁，丁丙所到
        bd = fg['丙丁独火'][g5][M[i]]
        d, b2 = fly_gan(mg, '丁'), fly_gan(mg, '丙')
        assert bd == (d if d == b2 == '中' else d + b2), (g5, M[i], bd)
    for j, mm in enumerate(M2):  # 月剋山家：两月纳音剋当年山运
        mgz = wuhu(g5[0], MZHI[2 * j])
        hit = [gp for gp in GROUPS if KE[ny(mgz)] == yun(g5[0], gp)]
        cell = fg['月剋山家'][g5][mm]
        got = (cell.replace('震艮巳山', '震艮巳') if cell != '—' else '')
        if (g5, mm) in (('丁壬', '十一十二月'), ('戊癸', '十一十二月')):           # 原印空格，按推法当有乾亥兑丁（竹林 z153R 同空）
            assert got == '' and hit == ['乾亥兑丁'], (g5, mm); continue
        assert got == (hit[0] if hit else ''), (g5, mm, cell, hit)
for k, v in FTGF.items():
    t = zi(k[1], -1)
    assert v == ''.join(fly_zhi(mz, t) for mz in MZHI), k
for k, v in FDGF.items():
    assert v == ''.join(fly_zhi(mz, zi(k, 4)) for mz in MZHI), k
for k, v in FDS.items():
    assert v == ''.join(fly_zhi(mz, k[1]) for mz in MZHI), k
assert XYJ['六阳年（子寅辰午申戌）'] == ''.join(GONG[i % 9] for i in range(12))
assert XYJ['六阴年（丑卯巳未酉亥）'] == ''.join(GONG[(GONG.index('离') + i) % 9] for i in range(12))
for k, v in DYJ.items():
    s = {'子午卯酉年': 8, '辰戌丑未年': 5, '寅申巳亥年': 2}[k]
    assert v == ''.join(NUM2G[(s - 1 - i) % 9 + 1] for i in range(12)), k
    # 476：大月建与本月建同宫（还位）之月
    hw = [MONTHS[i] for i, mz in enumerate(MZHI) if v[i] == HOME[mz]]
    assert hw == {'子午卯酉年': ['正', '七'], '辰戌丑未年': ['八', '九'], '寅申巳亥年': ['十一']}[k], (k, hw)
# 宗镜大月建（甲庚丁癸艮八、乙戊辛中五、丙己壬坤二）只在甲子至癸酉十年与元经合
ZJ = {g: s for gs, s in (('甲庚丁癸', 8), ('乙戊辛', 5), ('丙己壬', 2)) for g in gs}
YJ = lambda z: {'子午卯酉': 8, '辰戌丑未': 5, '寅申巳亥': 2}[next(k for k in ('子午卯酉', '辰戌丑未', '寅申巳亥') if z in k)]
same = [gz for gz in JIAZI if ZJ[gz[0]] == YJ(gz[1])]
assert JIAZI[:10] == same[:10] and JIAZI[10] not in same
# 飞宫天官符（432 义例例）：子年正月寅入中，亥到中宫；三月辰入中，亥到震
assert fly_zhi('寅', '亥') == '中' and fly_zhi('辰', '亥') == '震'
assert fly_zhi('寅', '辰') == '兑' and fly_zhi('卯', '辰') == '乾'              # 434 飞地官符例
log.append('月家飞宫：8 表逐格按推法复算；月剋山家丁壬、戊癸十一十二月两格原印空、按推法当有乾亥兑丁，其余全合（月家阴府并与协纪正阴府合；宗镜大月建只甲子至癸酉十年与元经合）')

# =====================================================================  月家神煞（B014-j910-yuejia）
YJ2 = {}
YJ2['月建 月破 月刑 月害'] = T('书页 476（PDF 239R）', {'月建': by(M, S(MZHI)), '月破': by(M, S('申酉戌亥子丑寅卯辰巳午未')),
                                                '月刑': by(M, S('巳子辰申午丑寅酉未亥卯戌')), '月害': by(M, S('巳辰卯寅丑子亥戌酉申未午'))})
YJ2['月厌地火 五鬼 厌对六仪'] = T('书页 479（PDF 240L）', {'月厌（地火同位）': by(M, S('戌酉申未午巳辰卯寅丑子亥')), '五鬼': by(M, S('寅丑子亥戌酉申未午巳辰卯')),
                                                     '厌对（六仪同位）': by(M, S('辰卯寅丑子亥戌酉申未午巳'))},
                         an='五鬼原文以年支起（480「子年在辰逆行」），表按月列，与月厌三合前辰同')
HX = {'孟月（正四七十）': '乙丑 甲戌 癸未 壬辰 辛丑 庚戌 己未', '仲月（二五八十一）': '甲子 癸酉 壬午 辛卯 庚子 己酉 戊午', '季月（三六九十二）': '壬申 辛巳 庚寅 己亥 戊申 丁巳'}
YJ2['火星日'] = T('书页 449（PDF 225L）', {k: v.split() for k, v in HX.items()},
                 an='原文只有歌诀与推法：「四孟甲子乾顺程，仲月兑宫甲子离，季在艮宫顺数去，日临兑位是火星」；此按推法排出各组日辰，与 apps/huangli/server/yuxiaji.ts HUOXING 表同')
yj = {k: v['data'] for k, v in YJ2.items()}
XING = dict(zip(ZHI, '卯戌巳子辰申午丑寅酉未亥'))
for i, mz in enumerate(MZHI):
    t = yj['月建 月破 月刑 月害']
    assert t['月破'][M[i]] == zi(mz, 6) and t['月刑'][M[i]] == XING[mz]
    assert t['月害'][M[i]] == nz['岁刑 六害']['六害'][mz]
    u = yj['月厌地火 五鬼 厌对六仪']
    assert u['月厌（地火同位）'][M[i]] == ZHI[(10 - i) % 12] and u['厌对（六仪同位）'][M[i]] == zi(u['月厌（地火同位）'][M[i]], 6)
    assert u['五鬼'][M[i]] == zi(u['月厌（地火同位）'][M[i]], 4)                   # 480「常居岁厌三合前辰」：厌前四辰
assert ''.join(yj['月建 月破 月刑 月害']['月刑'].values()) == nz['岁刑 六害']['岁刑']['寅'] + ''.join(nz['岁刑 六害']['岁刑'][z] for z in MZHI[1:])
for k, v in HX.items():
    s = {'孟': 6, '仲': 7, '季': 8}[k[0]]                                         # 孟乾六、仲兑七、季艮八起甲子
    assert v.split() == [gz for i, gz in enumerate(JIAZI) if (s - 1 + i) % 9 + 1 == 7], k
log.append('月家神煞：3 表；月破、月刑、月害（与岁刑六害同例）、月厌逆行、厌对冲厌、五鬼厌前四辰、火星日九宫推法全合')

# =====================================================================  古课（B014-j910-guke）
GK = []


def K(i, page, ti, ren, sz, zhi='', **kw):
    GK.append({'id': i, 'page': page, 'ti': ti, 'ren': ren, 'sizhu': sz.split(), 'zhi': zhi, **kw})


K('J910K01', '395', '太岁·坐太岁', '范公为信州曹氏葬子山午向', '庚子 戊子 壬申 庚子', '坐太岁向三煞，地支三合补山扶太岁而制向；三子太岁喜叠；丙奇到向丁奇到山')
K('J910K02', '395', '太岁·坐太岁', '李奉来为黄洲黄氏葬巳山亥向', '辛巳 辛丑 甲申 己巳', '巳丑与太岁三合，申日与太岁六合；时师议改子时',
  printed='「取己丑與太歲三合，甲日與太歲六合」（当作「巳丑」「申日」；竹林 z144R 同）')
K('J910K03', '397', '岁破·验课', '胡晖堂兄壬申年作艮山坤向宅（误坐艮兼寅）', '壬申 辛亥 丙午 庚寅', '兴工；屡退财')
K('J910K04', '397', '岁破·验课', '同上，购屋坐艮兼寅，隔八相生', '壬申 庚戌 辛卯 癸巳', '夷则生夹钟、夹钟生无射、无射生仲吕、仲吕合夷则；岁晚进宅连年退晦')
K('J910K05', '404', '三煞·制煞', '曾文辿为壬申宅主修午未三煞方', '甲辰 戊辰 壬子 庚子', '申子辰水局剋火煞；甲戊庚三奇；辰子两支不杂；谷雨前太阳在戌',
  printed='月柱原印「戊戌」（甲年无戊戌月；本例下文作「戊辰月」「辰子两支不杂」「谷雨前」，当作「戊辰」；竹林 z147L 首行被装订黑影遮住）；三奇原印「甲戌庚」，当作「甲戊庚」')
K('J910K06', '406', '三煞·化煞', '壬寅年修亥方', '壬寅 壬寅 壬寅 壬寅', '四壬禄聚亥')
K('J910K07', '406', '三煞·化煞', '乙酉年修辰方', '乙酉 庚辰 庚辰 庚辰', '一气皆金，不以岁煞论')
K('J910K08', '408', '戊己都天', '曾文辿造巳山亥向宅', '己巳 己巳 己巳 己巳', '己都天在巳；后发状元',
  printed='原印「用乙巳年月日時」（乙年无乙巳月；424 页曾公为宋氏作巳山用己巳四柱；当作「己巳」；竹林 z149R 同）')
K('J910K09', '408', '戊己都天', '杨公葬辰山戌向', '甲申 壬申 壬申 戊申', '甲年戊都天在辰，不忌')
K('J910K10', '409', '戊己都天·制', '麦秋蟾师修文塔（酉方）', '丁巳 乙巳 丙申 丙申', '己都天加酉为金煞，一丁两丙制之（同卷四 J4K01）')
K('J910K11', '414', '阴府·刘氏家藏', '开基新造壬山丙向', '己巳 壬申 丙子 丙申', '月犯阴府，未满百日丧一口（胡注：协纪己年壬山非阴府，必兼亥犯岁破）')
K('J910K12', '414', '阴府·制', '杨公为王氏葬艮山坤向', '甲子 戊辰 庚午 庚辰', '年犯甲木阴府，日时二庚七煞制')
K('J910K13', '414', '阴府·制', '范公为郑氏葬艮山坤向', '癸未 庚申 甲申 甲子', '日时犯阴府，月上一庚七煞制')
K('J910K14', '415', '阴府·化', '胡晖葬艮山坤向兼丑未（乙丑化命）', '甲戌 丙子 戊申 庚申', '申子会艮土生旺局；甲戊庚三奇；太阳躔斗十二度在艮丑之中')
K('J910K15', '417', '阴府·宗镜补龙', '曾文辿开乾山（其一）', '丁酉 己酉 甲申 己巳', '一气皆金，丁壬不得化木', printed='人名原印「曾文正」（同书各处作曾文辿；竹林 z152R 同）')
K('J910K16', '417', '阴府·宗镜补龙', '曾文辿开乾山（其二）', '己酉 癸酉 壬申 丁巳', '',
  printed='时柱「丁巳」与五鼠遁不合（壬日巳时为乙巳，丁时只有丁未）；竹林 z152R 同印，当作「丁未」')
K('J910K17', '424', '年剋·制', '杨公为伯氏作艮山', '丙申 丙申 丙申 丙申', '乙未金运四柱俱剋山；四丙火生艮土')
K('J910K18', '424', '年剋·制', '曾公为宋氏作巳山', '己巳 己巳 己巳 己巳', '辛未土运；四己巳木生火')
K('J910K19', '424', '年剋·制', '胡晖葬从兄显元巽山乾兼巳亥', '辛未 壬辰 壬申 乙巳', '山运水，辛未土剋；两壬比助；谷雨前六日木旺土衰')
K('J910K20', '426', '炙退·补', '曾文辿修卯方', '丙申 辛卯 乙卯 己卯', '三卯一气局补炙退')
K('J910K21', '430', '地官符·解讼', '杨筠松为人解讼（癸亥年地官符在卯）', '癸亥 戊午 甲午 丙寅', '午月卯木官符死；甲午天赦；修主乙亥命阴贵戊子，太岁入中宫顺飞戊子到震',
  printed='「以太陽入中宮」，竹林 z156L 作「以太歲入中宮」；癸亥入中顺遁戊子正到震，据竹林改')
K('J910K22', '430', '天官符·散讼', '又为人散讼，修天官符亥方', '丙子 癸巳 甲午 甲戌', '丙年阴贵在亥；四月活天赦到亥；甲午天赦',
  an='卷四 186 页 J4K16 同一四柱、同修乾亥方，作「胡公修乾亥方」，本页作杨筠松，两说并存')
K('J910K23', '446', '年独火·应验', '丁未年二月修离方', '丁未 癸卯 — —', '癸卯入中，丁到离；年独火在离，火应手发')
K('J910K24', '455', '大将军·群丑', '陈姓祖地坐酉向卯兼庚甲，作眼镜双坟', '甲戌 癸酉 丁巳 丙午', '七月二十九日午时；大将军白虎金神打头火群丑聚午；得八节丁奇、岁命贵人飞遁到午')

for k in GK:
    y, m, d, h = k['sizhu']
    if '—' not in (y, m): assert m == wuhu(y[0], m[1]), k['id']
    if '—' not in (d, h): assert (h == wushu(d[0], h[1])) != (k['id'] == 'J910K16'), k['id']
assert wuhu('甲', '戌') == '甲戌' and wuhu('甲', '辰') == '戊辰'                 # J910K05 原印戊戌不合
assert wuhu('乙', '巳') == '辛巳' and wuhu('己', '巳') == '己巳'                 # J910K08 原印乙巳不合
assert wushu('壬', '巳') == '乙巳' and wushu('壬', '未') == '丁未'               # J910K16
assert fly_gz('癸亥', '戊子') == '震'                                            # J910K21 太岁入中
assert fly_gz('癸卯', '丁未') == '离' and nz['年独火']['未'] == '离'              # J910K23
assert ny('乙未') == '金' and yun('丙', '震艮巳') == '金'                         # J910K17 艮山乙未金运（丙年木山墓未遁乙未）
assert ny('辛未') == '土' and yun('己', '震艮巳') == '土'                         # J910K18 巳山辛未土运
assert yun('辛', '水土山') == '水' and ny('辛未') == '土'                         # J910K19 巽山水运，辛未土剋
assert nz['炙退']['申'] == '卯'                                                  # J910K20 申年炙退在卯
assert nz['地官符']['亥'] == '卯' and nz['天官符']['子'] == '亥'                  # J910K21、K22
assert nz['大将军']['戌'] == nz['大煞（打头火、金匮）']['戌'] == nz['太阴吊客同位 丧门 白虎']['白虎']['戌'] == '午' and ng['天地金神']['天金神']['甲己'][:2] == '庚午'   # J910K24 甲戌年群丑聚午
log.append(f'古课 {len(GK)} 例：月柱五虎遁、时柱五鼠遁逐例合（J910K05 原印戊戌、J910K08 原印乙巳、J910K16 原印丁巳三处不合，已记 printed）；飞遁 2 处、山运 3 处合')

n = [dump('B014-j910-nianshen', '卷九、卷十年支神煞诸表，书页 393–469', N, 'data 为原文表格（年支子起）；printed 记原印改读；an 为按语与自检'),
     dump('B014-j910-niangan', '卷九、卷十年干神煞诸表，书页 407–452', NG, 'data 为原文表格（年干甲起，或甲己、乙庚……五组）；printed 记原印改读；an 为按语与自检'),
     dump('B014-j910-feigong', '卷九、卷十月家飞宫诸表，书页 419–472', FG, 'data 为原文表格（月正起）；printed 记原印改读；an 为按语与自检'),
     dump('B014-j910-yuejia', '卷十月家神煞诸表，书页 449、476–479', YJ2, 'data 为原文表格（月正起）；火星日由推法排出'),
     dump('B014-j910-guke', '卷九、卷十古课，书页 395–455', {k['id']: T(f'书页 {k["page"]}', {kk: v for kk, v in k.items() if kk not in ('id', 'page')}) for k in GK},
          '四柱按年月日时；printed 记原印与改读')]
print('\n'.join(log))
print(f'合计 {sum(x[0] for x in n)} 表 {sum(x[1] for x in n)} 格')
print('全部自检通过')
