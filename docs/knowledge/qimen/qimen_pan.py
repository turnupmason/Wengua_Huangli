# 时家奇门转盘：按 B046/B047 所述算法生成 18 局 × 60 时，并用两书所举例题自检。
import json, sys
GAN = '甲乙丙丁戊己庚辛壬癸'; ZHI = '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
RING = [1, 8, 3, 4, 9, 2, 7, 6]            # 坎艮震巽离坤兑乾（顺时针）
STAR = {1: '蓬', 2: '芮', 3: '冲', 4: '辅', 5: '禽', 6: '心', 7: '柱', 8: '任', 9: '英'}
DOOR = {1: '休', 2: '死', 3: '伤', 4: '杜', 6: '开', 7: '惊', 8: '生', 9: '景'}
GOD = ['符', '蛇', '阴', '合', '勾', '雀', '地', '天']   # 勾陈下兼白虎，朱雀下兼玄武
SEQ = '戊己庚辛壬癸丁丙乙'
XUN_YI = '戊己庚辛壬癸'                    # 甲子戊 甲戌己 甲申庚 甲午辛 甲辰壬 甲寅癸

def dipan(yang, ju):
    return {((ju - 1 + (k if yang else -k)) % 9) + 1: SEQ[k] for k in range(9)}

def pan(yang, ju, h, ji=None):
    """h: 时干支序号 0..59；ji: 中五寄宫（默认阴阳俱寄坤 2；一本阴遁寄艮 8）"""
    ji = ji or 2
    d = dipan(yang, ju); where = {g: p for p, g in d.items()}
    j = lambda p: ji if p == 5 else p
    stem = h % 10; yi = XUN_YI[(h - stem) // 10]
    src = where[yi]
    tg = yi if stem == 0 else GAN[stem]
    tgt = j(where[tg])
    off = RING.index(tgt) - RING.index(j(src))
    tian = {}
    for i, p in enumerate(RING):
        s = RING[(i - off) % 8]
        tian[p] = (STAR[s] + ('禽' if s == ji else ''), d[s] + (d[5] if s == ji else ''))
    land = j(((src - 1 + (stem if yang else -stem)) % 9) + 1)
    doff = RING.index(land) - RING.index(j(src))
    men = {RING[(RING.index(p) + doff) % 8]: DOOR[p] for p in RING}
    shen = {RING[(RING.index(tgt) + (k if yang else -k)) % 8]: GOD[k] for k in range(8)}
    return dict(di=d, tian=tian, men=men, shen=shen, zhifu=STAR[src], zhishi=DOOR[j(src)],
                fu_at=tgt, shi_at=land)

def find(pn, up, down):
    return [p for p in RING if up in pn['tian'][p][1] and pn['di'][p] == down]

H = JZ.index
checks = []
def ck(name, cond):
    checks.append((name, bool(cond)))

# 例题（括号内为出处）
p = pan(True, 1, H('丙寅')); ck('阳一局丙寅 甲加丙在艮=龙返首(B047歌注)', p['fu_at'] == 8 and p['tian'][8][1] == '戊' and p['di'][8] == '丙')
p = pan(True, 3, H('丁卯')); ck('阳三局丁卯 丙加甲子戊于震=鸟跌穴(B047)', find(p, '丙', '戊') == [3])
p = pan(True, 2, H('壬申')); ck('阳二局壬申 天芮加乾、辅庚临坤=天乙伏宫(B047)', p['fu_at'] == 6 and find(p, '庚', '戊') == [2])
p = pan(True, 9, H('庚午')); ck('阳九局庚午 天英加坤庚=天乙飞宫(B047)', p['fu_at'] == 2 and p['di'][2] == '庚')
p = pan(False, 4, H('丙寅')); ck('阴四局丙寅 天芮庚临艮癸=大格(B047)', find(p, '庚', '癸') == [8] and p['tian'][8][0].startswith('芮'))
p = pan(True, 3, H('丙寅')); ck('阳三局丙寅 天禽庚加巽己=刑格(B047)', find(p, '庚', '己') == [4])
p = pan(True, 5, H('癸酉')); ck('阳五局癸酉 天柱庚临艮辛=岁格(辛丑年)(B047)', find(p, '庚', '辛') == [8] and p['tian'][8][0] == '柱')
p = pan(True, 8, H('丁卯')); ck('阳八局丁卯 天任加坤、蓬庚到离己=月格(B047)', p['fu_at'] == 2 and find(p, '庚', '己') == [9])
p = pan(False, 5, H('丙寅')); ck('阴五局丙寅 冲庚加巽己=日格(B047)', find(p, '庚', '己') == [4] and p['tian'][7][0].startswith('芮'))
p = pan(True, 2, H('己丑')); ck('阳二局己丑 天辅加震三=时格(B047)', p['zhifu'] == '辅' and p['fu_at'] == 3 and p['tian'][3][1] == '庚')
p = pan(True, 4, H('戊子')); ck('阳四局戊子 天英癸加坎丁=腾蛇夭矫(B047)', find(p, '癸', '丁') == [1] and p['tian'][1][0] == '英')
p = pan(False, 3, H('壬申')); ck('阴三局壬申 丁加兑癸=朱雀投江(B047)', find(p, '丁', '癸') == [7] and p['fu_at'] == 8)
p = pan(False, 2, H('己亥')); ck('阴二局己亥 乙加艮辛=青龙逃走(B047)', find(p, '乙', '辛') == [8] and p['fu_at'] == 1)
p = pan(False, 2, H('壬申')); ck('阴二局壬申 任辛加震乙=白虎猖狂(B047)', find(p, '辛', '乙') == [3] and p['tian'][3][0] == '任')
p = pan(True, 1, H('癸酉')); ck('阳一局癸酉 任丙加坎甲子=鸟跌穴；休门与丙临坎(B047)', find(p, '丙', '戊') == [1] and p['men'][1] == '休')
p = pan(True, 4, H('乙未')); ck('阳四局乙未 乙加兑辛=龙逃走(B047)', find(p, '乙', '辛') == [7])
p = pan(True, 2, H('辛巳')); ck('阳二局辛巳 辛(禽)加坎乙=虎猖狂(B047)', find(p, '辛', '乙') == [1])
p = pan(False, 9, H('癸酉')); ck('阴九局癸酉 英加巽、景使在离、开门乙奇临乾(B047)', p['fu_at'] == 4 and p['men'][9] == '景' and p['men'][6] == '开' and p['tian'][6][1] == '乙')
p = pan(True, 1, H('丁卯')); ck('阳一局丁卯 休门值使到巽(B046门方演卦)', p['men'][4] == '休')
p = pan(True, 1, H('辛巳')); ck('阳一局辛巳 值符在坤、值使到离(B046符使演卦)', p['zhishi'] == '死' and p['men'][9] == '死')
p = pan(True, 2, H('戊寅')); ck('阳二局戊寅 甲戌值符加二宫、伤门加七宫、上临腾蛇(B046卷十)', p['fu_at'] == 2 and p['men'][7] == '伤' and p['shen'][7] == '蛇')
ck('同上 书言「丁加癸」，按转盘实为庚加癸（存疑）', find(p, '庚', '癸') == [7] and find(p, '丁', '癸') == [])
p = pan(False, 3, H('丙寅'), ji=8); ck('阴三局丙寅（阴遁寄艮）冲到艮、坎伤门、丁休六合同临兑(汉阴居士歌)',
    p['fu_at'] == 8 and p['men'][1] == '伤' and p['men'][7] == '休' and p['shen'][7] == '合' and '丁' in p['tian'][7][1])
p = pan(False, 3, H('丙寅')); ck('同上若阴遁寄坤则冲到坤（不合歌例）', p['fu_at'] == 2)

# 伏吟定时（B047 释反吟伏吟）
star_fu = {H(x) for x in ['戊辰', '己卯', '庚寅', '辛丑', '壬子', '癸亥']}
extra = []
for y in (True, False):
    for j in range(1, 10):
        for h in range(60):
            p = pan(y, j, h)
            if all(p['tian'][q][0][0] == STAR[q] for q in RING) and h not in star_fu and h % 10:
                d = dipan(y, j); w = {g: q for q, g in d.items()}
                extra.append({w[XUN_YI[(h - h % 10) // 10]], w[GAN[h % 10]]})
ck(f'星伏：旬首仪时与甲时之外另有 {len(extra)} 时，全因中五寄坤（仪在 2、干在 5 或反之）', all(e == {2, 5} for e in extra))
ck('六癸时门伏（阴阳皆同）', all(all(pan(y, j, h)['men'][p] == DOOR[p] for p in RING)
    for y in (True, False) for j in range(1, 10) for h in range(60) if h % 10 == 9))
for yang, ju, gz, door in [(True, 1, '庚戌', '死'), (True, 2, '庚子', '死'), (True, 3, '庚寅', '死'), (True, 4, '庚辰', '死'),
                           (True, 5, '庚午', '死'), (True, 9, '庚申', '死'), (False, 9, '庚戌', '生'), (False, 1, '庚申', '生')]:
    p = pan(yang, ju, H(gz), ji=(2 if yang else 8))
    ck(f'禽符多一庚时门伏 {"阳" if yang else "阴"}{ju}局{gz}（{door}门伏；阴遁按寄艮）', p['zhifu'] == '禽' and all(p['men'][q] == DOOR[q] for q in RING))
# 玉女守门：值使遁于地盘丁宫
yn = {0: '庚午', 1: '己卯', 2: '戊子', 3: '丁酉', 4: '丙午', 5: '乙卯'}
ck('玉女守门六时（地盘丁守值使之门）阴阳十八局皆成立', all(
    pan(y, j, H(gz))['shi_at'] == (lambda d: (2 if [k for k, v in d.items() if v == '丁'][0] == 5 else [k for k, v in d.items() if v == '丁'][0]))(dipan(y, j))
    for y in (True, False) for j in range(1, 10) for gz in yn.values()))

bad = [n for n, c in checks if not c]
for n, c in checks: print('OK ' if c else 'XX ', n)
print(len(checks), 'checks,', len(bad), 'failed')

if len(sys.argv) > 1:
    out = {'说明': '时家奇门转盘 18 局 × 60 时，按 B046《奇门遁甲统宗》卷一二、B047《御定奇门宝鉴》释义与钓叟歌注所述算法生成（交付本 B046 卷四至九局图标「略」，此为推算，不是原书照录）。中五寄坤（两书主说）。宫号洛书：1坎2坤3震4巽5中6乾7兑8艮9离。每宫格式：地盘干/天盘星+干/门/神（神：符蛇阴合勾雀地天，勾兼白虎、雀兼玄武）。AI 生成，创始人 2026-12-06 授权默认审定。',
           '自检': [{'项': n, '通过': c} for n, c in checks], '局': {}}
    for yang in (True, False):
        for ju in range(1, 10):
            rows = {}
            for h in range(60):
                p = pan(yang, ju, h)
                rows[JZ[h]] = {'值符': p['zhifu'], '值使': p['zhishi'],
                               '宫': {str(q): f"{p['di'][q]}/{''.join(p['tian'][q]) if q != 5 else '-'}/{p['men'].get(q, '-')}/{p['shen'].get(q, '-')}" for q in range(1, 10)}}
            out['局'][('阳' if yang else '阴') + str(ju)] = {'地盘': {str(q): dipan(yang, ju)[q] for q in range(1, 10)}, '时': rows}
    json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
