# B046《奇门遁甲统宗》、B047《御定奇门宝鉴》时家奇门推法（转盘法），供 build_data.py、selfcheck.py 共用。
# 算法照 B046 卷一「遁甲起例」、卷二「阳遁／阴遁／以旬首取符使法／值符加时干法／值使加时支法／小值符加大值符法」，
# B047 释六仪遁六甲、释直符直使、钓叟歌注「直符常以加时干，直使逆顺时支去」。思路同 docs/knowledge/qimen/qimen_pan.py（只读参考），本文件独立。
# AI 编写；创始人 2026-12-06 授权默认审定。
GAN = '甲乙丙丁戊己庚辛壬癸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
JZI = {g: i for i, g in enumerate(JZ)}
RING = [1, 8, 3, 4, 9, 2, 7, 6]                 # 外八宫顺时针：坎艮震巽离坤兑乾
GUA = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离'}
GONG = {v: k for k, v in GUA.items()}
STAR = {1: '蓬', 2: '芮', 3: '冲', 4: '辅', 5: '禽', 6: '心', 7: '柱', 8: '任', 9: '英'}
DOOR = {1: '休', 2: '死', 3: '伤', 4: '杜', 6: '开', 7: '惊', 8: '生', 9: '景'}
GOD = ['符', '蛇', '阴', '合', '勾', '雀', '地', '天']   # B046：勾陈下兼白虎、朱雀下兼玄武；B047 第五、六位称白虎、玄武
SEQ = '戊己庚辛壬癸丁丙乙'                       # 六仪顺序后接三奇
XUN_YI = '戊己庚辛壬癸'                          # 甲子戊 甲戌己 甲申庚 甲午辛 甲辰壬 甲寅癸
WX_GAN = dict(zip(GAN, '木木火火土土金金水水'))
WX_ZHI = dict(zip(ZHI, '水土木木土火火土金金土水'))
WX_GONG = {1: '水', 2: '土', 3: '木', 4: '木', 5: '土', 6: '金', 7: '金', 8: '土', 9: '火'}
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
QI24 = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种',
        '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪']


def valid_gz(s):
    return len(s) == 2 and s[0] in GAN and s[1] in ZHI and (GAN.index(s[0]) - ZHI.index(s[1])) % 2 == 0


def dipan(yang, ju):
    """地盘：阳遁戊起 ju 宫顺布（含中五），阴遁逆布。返回 {宫: 干}。"""
    return {((ju - 1 + (k if yang else -k)) % 9) + 1: SEQ[k] for k in range(9)}


def xun_of(h):
    """时干支序号 → 旬首仪（戊己庚辛壬癸）。"""
    return XUN_YI[h // 10]


def pan(yang, ju, h, ji=2):
    """转盘一时。h：时干支序号 0..59；ji：中五寄宫（2 寄坤，两书主说；8 寄艮，一本阴遁）。
    返回 di 地盘、tian {宫: (星, 天盘干)}、men {宫: 门}、shen {宫: 神}、值符星、值使门、值符所到宫、值使所到宫。"""
    d = dipan(yang, ju)
    where = {g: p for p, g in d.items()}
    j = lambda p: ji if p == 5 else p
    stem = h % 10
    yi = xun_of(h)
    src = where[yi]
    tg = yi if stem == 0 else GAN[stem]          # 甲时用旬首之仪
    tgt = j(where[tg])
    off = RING.index(tgt) - RING.index(j(src))
    tian = {}
    for i, p in enumerate(RING):
        s = RING[(i - off) % 8]
        tian[p] = (STAR[s] + ('禽' if s == ji else ''), d[s] + (d[5] if s == ji else ''))
    land = j(((src - 1 + (stem if yang else -stem)) % 9) + 1)   # 值使：旬首宫起，阳顺阴逆数到时支（每时一宫，含中五）
    doff = RING.index(land) - RING.index(j(src))
    men = {RING[(RING.index(p) + doff) % 8]: DOOR[p] for p in RING}
    shen = {RING[(RING.index(tgt) + (k if yang else -k)) % 8]: GOD[k] for k in range(8)}
    return dict(di=d, tian=tian, men=men, shen=shen, zhifu=STAR[src], zhishi=DOOR[j(src)], fu_src=src,
                fu_at=tgt, shi_at=land)


def cell(p, q):
    """与 data/B046-qimen-1080ju.json 相同的每宫字串：地盘干/天盘星+干/门/神。"""
    return f"{p['di'][q]}/{''.join(p['tian'][q]) if q != 5 else '-'}/{p['men'].get(q, '-')}/{p['shen'].get(q, '-')}"


def over(p, up, down):
    """天盘含 up 干、地盘为 down 干的宫（天盘干可为两字：寄宫带中五之干）。"""
    return [q for q in RING if up in p['tian'][q][1] and p['di'][q] == down]


def stem_at(p, g):
    """天盘某干所在宫（含寄宫带入者）。"""
    return [q for q in RING if g in p['tian'][q][1]]


# 局数：B046 卷一「阴阳二遁顺逆起例」（段 52）；B047 释八卦分八节（段 53）分组同
JU = {'冬至': (1, 7, 4), '小寒': (2, 8, 5), '大寒': (3, 9, 6), '立春': (8, 5, 2), '雨水': (9, 6, 3), '惊蛰': (1, 7, 4),
      '春分': (3, 9, 6), '清明': (4, 1, 7), '谷雨': (5, 2, 8), '立夏': (4, 1, 7), '小满': (5, 2, 8), '芒种': (6, 3, 9),
      '夏至': (9, 3, 6), '小暑': (8, 2, 5), '大暑': (7, 1, 4), '立秋': (2, 5, 8), '处暑': (1, 4, 7), '白露': (9, 3, 6),
      '秋分': (7, 1, 4), '寒露': (6, 9, 3), '霜降': (5, 8, 2), '立冬': (6, 9, 3), '小雪': (5, 8, 2), '大雪': (4, 7, 1)}
YANG_QI = set(QI24[:12])


def yuan_of_day(d):
    """日干支序号 → 上中下元（符头支：子午卯酉上、寅申巳亥中、辰戌丑未下）。"""
    fu = d - d % 5
    z = ZHI[fu % 12]
    return '上' if z in '子午卯酉' else '中' if z in '寅申巳亥' else '下'


def wubuyu_b047(day_gan):
    """B047 释五不遇时：庚加午逆行、越过戌亥，日干从庚上逆数之下即五不遇时（一日一时）。"""
    # 时干庚辛壬癸甲乙丙丁戊己 依次配支 午巳辰卯寅丑子（越过亥戌）酉申未；日干甲乙丙……依次对之
    zs = '午巳辰卯寅丑子酉申未'
    gs = '庚辛壬癸甲乙丙丁戊己'
    i = GAN.index(day_gan)
    return gs[i] + zs[i]


def wubuyu_all(day_gan):
    """时干克日干（阳克阳、阴克阴）在本日五鼠遁十二时中的全部时辰。"""
    start = GAN.index('甲丙戊庚壬'[GAN.index(day_gan) % 5])
    out = []
    for i in range(12):
        hg = GAN[(start + i) % 10]
        if KE[WX_GAN[hg]] == WX_GAN[day_gan] and GAN.index(hg) % 2 == GAN.index(day_gan) % 2:
            out.append(hg + ZHI[i])
    return out
