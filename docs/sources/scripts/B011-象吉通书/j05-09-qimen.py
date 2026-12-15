# B011 卷七至卷九 奇门遁甲：按本书卷七、卷八起例（上 12279–12381、14762–14838）推算阴阳二遁一千八十局（转盘），
# 供 j05-09-build.py 调用，并用卷八、卷九 OCR 残存的「门＋天盘干」串与页眉节气元次自检。
# 起例要点（本书原文）：阳遁顺布六仪、逆布三奇；阴遁逆布六仪、顺布三奇（12282）；
#   旬首六仪：甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸（11992）；甲辰时起中五宫以天禽为直符、死门为直使（12376）；
#   直符加时干、直使加时支（顺逆依阴阳遁数宫）（12379–12381，11990）；八神：直符、腾蛇、太阴、六合、勾陈、朱雀、九地、九天（11908）；
#   卷八逐时行列：自坎起依 坎艮震巽离坤兑乾 八宫列「门＋天盘干」（12385–12391 可辨读残行）。
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
YI = '戊己庚辛壬癸丁丙乙'            # 六仪三奇布局次序
XUN = {0: '戊', 10: '己', 20: '庚', 30: '辛', 40: '壬', 50: '癸'}  # 旬首甲子…甲寅 → 所遁之仪
RING = [1, 8, 3, 4, 9, 2, 7, 6]      # 坎艮震巽离坤兑乾（顺时针）
STAR = {1: '蓬', 8: '任', 3: '冲', 4: '辅', 9: '英', 2: '芮', 7: '柱', 6: '心', 5: '禽'}
DOOR = {1: '休', 8: '生', 3: '伤', 4: '杜', 9: '景', 2: '死', 7: '惊', 6: '开'}
GUA = {1: '坎', 8: '艮', 3: '震', 4: '巽', 9: '离', 2: '坤', 7: '兑', 6: '乾', 5: '中'}
GOD = ['直符', '腾蛇', '太阴', '六合', '勾陈', '朱雀', '九地', '九天']


def dipan(yang, ju):
    """地盘：宫 → 干。阳遁自局数宫起戊顺排 1→9，阴遁逆排。"""
    d, p = {}, ju
    for s in YI:
        d[p] = s
        p = p % 9 + 1 if yang else (p - 2) % 9 + 1
    return d


def ring_shift(frm, to):
    f, t = (2 if frm == 5 else frm), (2 if to == 5 else to)  # 中五寄坤二
    return (RING.index(t) - RING.index(f)) % 8


def pan(yang, ju, hour):
    """一局一时：返回直符星、直使门、直符宫、直使宫与八宫（门、天盘干、地盘干、星、神）。"""
    d = dipan(yang, ju)
    pos = {s: p for p, s in d.items()}
    k = JIAZI.index(hour)
    xun = k // 10 * 10
    yi = XUN[xun]
    fu_home = pos[yi]                                   # 旬首仪所在宫 = 直符本宫
    zhifu, zhishi = STAR[fu_home], DOOR[2 if fu_home == 5 else fu_home]
    tg = hour[0] if hour[0] != '甲' else yi             # 时干（甲遁于旬首仪）
    fu_to = pos[tg]
    n = k - xun                                          # 旬内第几时
    shi_to = (fu_home - 1 + n) % 9 + 1 if yang else (fu_home - 1 - n) % 9 + 1
    s_star = ring_shift(fu_home, fu_to)
    s_door = ring_shift(fu_home, shi_to)
    out = {}
    for i, p in enumerate(RING):
        src_s = RING[(i - s_star) % 8]                   # 移到本宫的原宫（星与天盘干同行）
        src_d = RING[(i - s_door) % 8]
        tian = d[src_s] + (d[5] if src_s == 2 else '')   # 天芮宫带中五寄干
        out[p] = {'门': DOOR[src_d], '天盘': tian, '地盘': d[p] + (d[5] if p == 2 else ''),
                  '星': STAR[src_s] + ('禽' if src_s == 2 else '')}
    fu_at = 2 if fu_to == 5 else fu_to
    i0 = RING.index(fu_at)
    for j, g in enumerate(GOD):
        out[RING[(i0 + j) % 8 if yang else (i0 - j) % 8]]['神'] = g
    return {'直符': zhifu, '直使': zhishi + '门', '直符宫': fu_to, '直使宫': shi_to, '宫': out}


def ge(yang, ju, hour, p):
    """逐宫吉凶格（只用不须日干的格；须日干者另注「若某日」）。依卷九格局表 14762–14824。"""
    res = []
    hs = hour[0] if hour[0] != '甲' else XUN[JIAZI.index(hour) // 10 * 10]
    fu_gan = XUN[JIAZI.index(hour) // 10 * 10]
    for q, c in p['宫'].items():
        t, dgan, door, god = c['天盘'][0], c['地盘'][0], c['门'], c.get('神')
        g = []
        if t == '丙' and dgan == fu_gan: g.append('鸟跌穴')
        if t == fu_gan and dgan == '丙': g.append('龙返首')
        if door in '开生' and t == '丙' and dgan == '戊': g.append('天遁')
        if door == '开' and t == '乙' and dgan == '己': g.append('地遁')
        if door == '休' and t == '丁' and god == '太阴': g.append('人遁')
        if t == '乙' and dgan == '辛': g.append('龙逃走')
        if t == '辛' and dgan == '乙': g.append('虎猖狂')
        if t == '癸' and dgan == '丁': g.append('蛇夭矫')
        if t == '丁' and dgan == '癸': g.append('雀投江')
        if t == '庚' and dgan == '癸': g.append('大格')
        if t == '庚' and dgan == '壬': g.append('小格')
        if t == '庚' and dgan == '己': g.append('刑格')
        if t == '丙' and dgan == '庚': g.append('荧入白')
        if t == '庚' and dgan == '丙': g.append('白入荧')
        if t == '庚' and dgan == fu_gan: g.append('伏宫格')
        if t == fu_gan and dgan == '庚': g.append('飞宫格')
        if t == '庚' and dgan == hs: g.append('时格')
        if t == '丙' and dgan == hs: g.append('悖格（时）')
        if t == '癸' and dgan == hs: g.append('天网')
        if t == '壬' and dgan == hs: g.append('地网')
        if (t == '乙' and q == 2) or (t in '丙丁' and q == 6): g.append('三奇入墓')
        if (t == '乙' and dgan in '戊庚' and False): pass
        if t == '乙' and dgan in ('辛', '己') and False: pass
        if door in '开休生' and t in '乙丙丁': g.append('奇门（' + door + '门' + t + '奇）')
        if g:
            res.append((q, g))
    if p['直符宫'] == JIAZI and False:
        pass
    # 伏吟：直符仍在本宫；反吟：直符到对宫
    return res


def table():
    rows = []
    for yang in (True, False):
        for ju in range(1, 10):
            for h in JIAZI:
                p = pan(yang, ju, h)
                line = ''.join(p['宫'][q]['门'] + p['宫'][q]['天盘'][0] for q in RING)
                fu_home = {s: q for q, s in dipan(yang, ju).items()}[XUN[JIAZI.index(h) // 10 * 10]]
                extra = []
                if p['直符宫'] == fu_home: extra.append('伏吟')
                if p['直符宫'] != 5 and fu_home != 5 and p['直符宫'] == 10 - fu_home: extra.append('反吟')
                rows.append({'遁': '阳' if yang else '阴', '局': ju, '时': h, '直符': p['直符'], '直使': p['直使'],
                             '直符宫': p['直符宫'], '直使宫': p['直使宫'], '八宫': {GUA[q]: p['宫'][q] for q in RING},
                             '行': line, '格': {GUA[q]: g for q, g in ge(yang, ju, h, p)}, '盘格': extra})
    return rows


if __name__ == '__main__':
    r = table()
    one = [x for x in r if x['遁'] == '阳' and x['局'] == 1]
    print(one[0]['行'], one[1]['行'], one[1]['直使宫'], one[1]['直符宫'], one[2]['直使宫'], one[2]['直符宫'])
