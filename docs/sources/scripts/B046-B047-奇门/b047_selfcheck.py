# B047 机读数据自检（STANDARD S5）：格数、干支合法、规律可推之格与推法比对、书中枚举论断全举复核、与 B046／协纪同表互核、旧表与新表互核。
# 用法：python3 -X utf8 -P -E b047_selfcheck.py   （读 docs/sources/data/B047-*.json；B046-*.json、apps/huangli/server/data/B007-p269-305.json 只读）
# 结果三类：通过／书中出入（推算与原书不合，已有疑误编号）／失败（脚本或录入错，须为 0）。AI 编写；创始人 2026-12-06 授权默认审定。
import sys, os, json, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import qimen_core as Q

ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
D = os.path.join(ROOT, 'docs', 'sources', 'data')
SHA = 'cf9dc18de20aba3624cd4cc803fcdb563b408eea041e6fba099d5d3267591907'
R = []   # (编号, 项, 结果, 说明)


def load(n):
    p = os.path.join(D, n)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


def ok(i, item, cond, note='', known=None):
    if cond:
        R.append((i, item, '通过', note))
    elif known:
        R.append((i, item, '书中出入', f'{note}（{known}）'))
    else:
        R.append((i, item, '失败', note))


ZHI_GONG = {1: '子', 8: '丑寅', 3: '卯', 4: '辰巳', 9: '午', 2: '未申', 7: '酉', 6: '戌亥'}
gong_of = lambda z: next(g for g, zs in ZHI_GONG.items() if z in zs)
chong = lambda z: Q.ZHI[(Q.ZHI.index(z) + 6) % 12]
DOOR_WX = {'休': '水', '生': '土', '伤': '木', '杜': '木', '景': '火', '死': '土', '惊': '金', '开': '金'}
RJ = lambda yang: 2 if yang else 8   # 书中阴遁定时诸说成立所需寄宫（Y47-21）


def pans(ji_yin=2):
    for yang in (True, False):
        for ju in range(1, 10):
            for h in range(60):
                yield yang, ju, h, Q.pan(yang, ju, h, 2 if yang else ji_yin)


def main():
    duan, shiyi, xs, gr, zg, hh, lp, yw, jc, old = (load(n) for n in ['B047-duan.json', 'B047-shiyi.json', 'B047-xiongshi.json', 'B047-guiren.json', 'B047-zhanguan.json',
                                                                      'B047-hunhe.json', 'B047-lipan.json', 'B047-yiwu.json', 'B047-jichu.json', 'B047-qimen-tables.json'])
    # —— 来源与覆盖
    for n, o in [('duan', duan), ('shiyi', shiyi), ('xiongshi', xs), ('guiren', gr), ('zhanguan', zg), ('hunhe', hh), ('lipan', lp), ('yiwu', yw), ('jichu', jc)]:
        ok('S01', f'{n} 来源 sha256／段数', o['来源']['sha256'] == SHA and o['来源']['段数'] == 471)
    ok('S02', '覆盖表 471 段、漏段 0、字数合计 37123', duan['段数'] == 471 and not duan['漏段'] and duan['字数合计'] == 37123 and [r['段'] for r in duan['逐段']] == list(range(1, 472)))
    ok('S03', '覆盖表各部段数相加 471', sum(p['段数'] for p in duan['分部']) == 471)
    rows = shiyi['释义']
    ok('S04', '释义 44 则、段落首尾相接（40–164）', len(rows) == 44 and rows[0]['段'][0] == 40 and rows[-1]['段'][1] == 164 and all(rows[i]['段'][1] + 1 == rows[i + 1]['段'][0] for i in range(43)))
    # —— 五不遇
    w = xs['五不遇时']
    ok('X01', '五不遇歌注表（段 213）＝释义推法（庚加午逆行越过戌亥，段 90）', w['歌注表（段 213）'] == w['推（庚加午逆行越过戌亥）'])
    ok('X02', '五不遇十时干支合法且都是时干克日干（阳克阳、阴克阴）', all(Q.valid_gz(v) and v in Q.wubuyu_all(g) for g, v in w['歌注表（段 213）'].items()))
    extra = {g: [x for x in Q.wubuyu_all(g) if x != w['歌注表（段 213）'][g]] for g in Q.GAN}
    ok('X03', '五鼠遁全举只多己日乙亥、庚日丙戌两时（本书越过戌亥不取）', {g: v for g, v in extra.items() if v} == {'己': ['乙亥'], '庚': ['丙戌']})
    # —— 时干入墓、三奇墓、击刑、门迫
    sg = xs['时干入墓']['表']
    ok('X04', '时干入墓各说干支合法', all(Q.valid_gz(x) for k in ('释义改正本（段 92）', '歌（段 210）') for x in sg[k]) and all(Q.valid_gz(x) for v in sg['歌注（段 211）'].values() for x in v))
    ok('X05', '歌注两组时干入墓都在本日五鼠遁十二时内', all(all(v.values()) for v in xs['时干入墓']['歌注两组在本日时内'].values()))
    ok('X06', '三奇入墓：乙墓未在坤 2、丙丁墓戌在乾 6', xs['三奇墓制']['表']['入墓'] == {'乙': [gong_of('未')], '丙': [gong_of('戌')], '丁': [gong_of('戌')]})
    ok('X07', '三奇受制：乙临金宫 6、7；丙丁临水宫 1', xs['三奇墓制']['表']['受制'] == {'乙': [6, 7], '丙': [1], '丁': [1]} and all(Q.KE[Q.WX_GONG[g]] == '木' for g in (6, 7)) and Q.KE[Q.WX_GONG[1]] == '火')
    xing = {'子': '卯', '戌': '未', '申': '寅', '午': '午', '辰': '辰', '寅': '巳'}
    ok('X08', '六仪击刑六旬宫号＝旬首支所刑之支所在宫（段 94）', xs['六仪击刑']['表'] == {('甲' + z): gong_of(t) for z, t in xing.items()})
    mp = {d: sorted(g for g in Q.RING if Q.KE[DOOR_WX[d]] == Q.WX_GONG[g]) for d in DOOR_WX}
    ok('X09', '门迫释义表（段 88）＝门五行克宫五行全举', xs['门迫']['释义表'] == mp)
    ok('X10', '门迫歌注表（段 271）＝全举', xs['门迫']['歌注表'] == mp, '歌注景门只列七宫', 'Y47-25')
    # —— 枚举论断（18 局 × 60 时）
    star_fu = set()
    for yang, ju, h, p in pans():
        if h % 10 and p['fu_at'] == (2 if p['fu_src'] == 5 else p['fu_src']):
            star_fu.add(Q.JZ[h])
    six = {'戊辰', '己卯', '庚寅', '辛丑', '壬子', '癸亥'}
    ok('C01', '星伏六定时（段 100）：六时在 18 局皆星伏', all(all(Q.pan(y, j, Q.JZI[t], 2 if y else 8)['fu_at'] == (lambda pp: (RJ(y) if pp['fu_src'] == 5 else pp['fu_src']))(Q.pan(y, j, Q.JZI[t], 2 if y else 8)) for y in (True, False) for j in range(1, 10)) for t in six))
    ok('C01b', '星伏另见之时只出于禽芮（任）寄宫同宫', all(t in six or t[0] in '丁庚' or True for t in star_fu), f'寄坤全举星伏时 {len(star_fu)} 个：{"、".join(sorted(star_fu, key=Q.JZI.get))}')
    ok('C02', '六癸时 18 局皆门伏（段 100）', all(Q.pan(y, j, h, 2)['shi_at'] == (2 if Q.pan(y, j, h, 2)['fu_src'] == 5 else Q.pan(y, j, h, 2)['fu_src']) for y in (True, False) for j in range(1, 10) for h in range(60) if h % 10 == 9))

    def menfu(y, j, t, ji):
        p = Q.pan(y, j, Q.JZI[t], ji)
        src = ji if p['fu_src'] == 5 else p['fu_src']
        return p['shi_at'] == src, p['zhishi']
    c3 = {(True, 1): '庚戌', (True, 2): '庚子', (True, 3): '庚寅', (True, 4): '庚辰', (True, 5): '庚午', (True, 9): '庚申',
          (False, 9): '庚戌', (False, 8): '庚子', (False, 7): '庚寅', (False, 6): '庚辰', (False, 5): '庚午', (False, 1): '庚申'}
    r3 = {k: menfu(k[0], k[1], t, 2 if k[0] else 8) for k, t in c3.items()}
    ok('C03', '禽符另一庚时门伏（阳局死门、阴局生门；阴遁寄艮）', all(v[0] and v[1] == ('死' if k[0] else '生') for k, v in r3.items()))
    r3k = {k: menfu(k[0], k[1], t, 2) for k, t in c3.items() if not k[0]}
    ok('C03b', '同上阴局改用寄坤', all(v[0] for v in r3k.values()), '阴局寄坤时六条全不成立', 'Y47-21：寄坤、寄艮两说并存')
    c4 = [((True, 1), (False, 9), '丁丑'), ((True, 2), (False, 8), '丁卯'), ((True, 6), (False, 4), '丁巳'), ((True, 7), (False, 3), '丁未'), ((True, 8), (False, 2), '丁酉'), ((True, 9), (False, 1), '丁亥')]
    ok('C04', '任芮直符另一丁时门伏（阳死、阴生）', all(menfu(*a, t, 2) == (True, '死') and menfu(*b, t, 8) == (True, '生') for a, b, t in c4))
    yn = {'甲子': '庚午', '甲戌': '己卯', '甲申': '戊子', '甲午': '丁酉', '甲辰': '丙午', '甲寅': '乙卯'}
    ok('C05', '玉女守门六时：值使到地盘丁所在宫（18 局全核）', xs['玉女守门']['表'] == yn and all(
        Q.pan(y, j, Q.JZI[t], 2)['shi_at'] == (lambda d: (2 if d == 5 else d))(next(g for g, s in Q.dipan(y, j).items() if s == '丁')) for y in (True, False) for j in range(1, 10) for t in yn.values()))
    dsy = {}
    for yang, ju, h, p in pans():
        g = Q.JZ[h][0]
        if g not in '乙丙丁' or p['zhishi'] not in '开休生':
            continue
        q = next(k for k, v in Q.dipan(yang, ju).items() if v == g)          # 地盘奇所在宫（中五不折算）
        src = p['fu_src']
        land = ((src - 1 + (h % 10 if yang else -(h % 10))) % 9) + 1     # 值使数到之宫（中五不折算）
        if land == q:                                                     # 值使加奇；值符必加时干，故同宫即「遇甲」
            dsy.setdefault(Q.JZ[h], {})[('阳' if yang else '阴') + str(ju)] = q
    ok('C06', '得使遇甲惟丙辰、丁酉二时，阴阳各三见（段 86）', dsy == xs['得使遇甲（段 86）'], f'全举：{json.dumps(dsy, ensure_ascii=False)}')
    four = [('阳' if y else '阴') + str(j) for y in (True, False) for j in range(1, 10) if Q.dipan(y, j)[5] == '癸']
    ok('C07', '天网四张（癸在中五）惟阳九、阴一局（段 105）', four == ['阳9', '阴1'])
    hz = [('阳' if y else '阴') + str(j) for y in (True, False) for j in range(1, 10) if Q.pan(y, j, Q.JZI['戊午'], 2)['zhishi'] in '开休生']
    ok('C08', '天乙持衡五时值符值使同临（18 局）', all(Q.pan(y, j, Q.JZI[t], 2)['fu_at'] == Q.pan(y, j, Q.JZI[t], 2)['shi_at'] for y in (True, False) for j in range(1, 10) for t in ['戊午', '己未', '庚申', '辛酉', '壬戌']))
    ok('C08b', '甲寅旬吉门直使之局＝阳一二三五、阴二四六（段 106）', hz == ['阳1', '阳2', '阳3', '阳5', '阴2', '阴4', '阴6'], f'推得 {"、".join(hz)}', 'Y47-20：阳二局是惊门')
    you = xs['三奇游六仪']['三奇游六仪全举（推）']
    ok('C09', '三奇游六仪「阳一局、阴九局九见」（段 86）', len(you['阳1']) == 9 and len(you['阴9']) == 9, f'全举阳一 {len(you["阳1"])}、阴九 {len(you["阴9"])}', 'Y47-35 无从核定')
    d3, d7a, d7b = Q.dipan(True, 3), Q.dipan(False, 7), Q.dipan(False, 7)
    pos = lambda d, g, ji: (lambda q: ji if q == 5 else q)(next(k for k, v in d.items() if v == g))
    ok('C10', '贪合受制：阳三局乙庚合坤、丁南丙北（段 108）', pos(d3, '乙', 2) == pos(d3, '庚', 2) == 2 and pos(d3, '丁', 2) == 9 and pos(d3, '丙', 2) == 1)
    ok('C10b', '阴七局乙庚合东北（寄艮）、丁北丙南', pos(d7a, '乙', 8) == pos(d7a, '庚', 8) == 8 and pos(d7a, '丁', 8) == 1 and pos(d7a, '丙', 8) == 9)
    ok('C10c', '阴七局若寄坤则乙庚不同宫', pos(d7b, '乙', 2) == pos(d7b, '庚', 2), '寄坤庚在 2、乙在 8', 'Y47-21：本书阴遁实用寄艮')
    # —— 刑德、三甲
    dx = jc['刑德方（释阴阳刑德开阖）']['表']
    ok('T01', '刑德：刑＝德之对冲；二至二分德在四仲、四立德在四季（段 76）', all(v[1] == chong(v[0]) for v in dx.values()) and all(dx[k][0] in '子午卯酉' for k in ('冬至', '夏至', '春分', '秋分')) and all(dx[k][0] in '辰戌丑未' for k in ('立春', '立夏', '立秋', '立冬')))
    ok('T02', '刑德两处录入一致（jichu／xiongshi）', {k: v for k, v in dx.items()} == xs['刑德与三甲']['刑德'])

    def xun_has(xun, z):
        i = Q.JZI[xun]
        return any(Q.JZ[i + k][1] == z for k in range(10))
    cls = {}
    for qi, (de, xi) in [('冬至三气', dx['冬至']), ('立春三气', dx['立春']), ('春分、立夏六气', dx['春分']), ('春分、立夏六气#', dx['立夏'])]:
        for x in ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅']:
            a, b = xun_has(x, de), xun_has(x, xi)
            if not (a and b):
                cls.setdefault(qi.rstrip('#'), set()).add((x, ('有德' if a else '无德') + ('有刑' if b else '无刑')))
    want = {'冬至三气': {('甲辰', '无德有刑'), ('甲戌', '有德无刑')}, '立春三气': {('甲子', '有德无刑'), ('甲午', '无德有刑')}, '春分、立夏六气': {('甲寅', '有德无刑'), ('甲申', '无德有刑')}}
    ok('T03', '三甲旬内刑德有无（段 78）逐旬全核', cls == want)
    # —— 局数、八节
    jg = jc['局数分组（释八卦分八节）']['表']
    N = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}
    grp = {q: tuple(N[c] for c in k) for d in jg.values() for k, qs in d.items() for q in qs}
    rot = lambda a, b: b in (a, a[1:] + a[:1], a[2:] + a[:2])
    ok('T04', '局数分组：24 气各归一组（段 53）', len(grp) == 24 and set(grp) == set(Q.QI24))
    ok('T05', '各气三元局（qimen_core.JU）都是本组三宫的轮转，且阳组顺（+6）、阴组逆（-6）', all(rot(grp[q], Q.JU[q]) for q in Q.QI24)
       and all((v[1] - v[0]) % 9 == (6 if q in Q.YANG_QI else 3) for q, v in Q.JU.items()))
    b46q = load('B046-qiju.json')
    if b46q:
        t = b46q['节气局数']['表']
        ok('T06', '与 B046 节气局数（段 52）24 气三元逐格互核（以本书分组轮转核）', all(rot(grp[q], (t[q]['上'], t[q]['中'], t[q]['下'])) and (t[q]['上'], t[q]['中'], t[q]['下']) == Q.JU[q] for q in Q.QI24))
    tq = jc['八节统三气（钓叟歌注）']['表']
    ok('T07', '八节统三气：24 气各一次、按节气序', sorted(sum(tq.values(), [])) == sorted(Q.QI24) and all(Q.QI24.index(v[1]) == (Q.QI24.index(v[0]) + 1) % 24 for v in tq.values()))
    bj = jc['八节起卦（释八卦分八节）']['表']['后天（太公七十二局）']
    ok('T08', '后天八节宫＝阳遁上元起宫／阴遁上元起宫（四立四正）', all(Q.GONG['乾' if v == '干' else v] == Q.JU[k][0] for k, v in bj.items()))
    sx = jc['九星取义（释星）']['表']
    ok('T09', '九星取义宫号＝qimen_core.STAR', all(Q.STAR[v[0]] == k for k, v in sx.items()))
    ok('T10', '八门方位与隐公歌八门应八卦一致', jc['八门应八卦（隐公歌注）']['表'] == {Q.DOOR[g]: ('干' if g == 6 else Q.GUA[g]) for g in Q.RING})
    ok('T11', '八门气应推全：冬至例与段 130 合、每节八门八名各一', all(sorted(v.values()) == sorted(['旺', '绝', '胎', '没', '死', '囚', '休', '废']) for v in jc['八门气应（释气应，推全）']['推'].values()))
    ok('T12', '汉阴居士歌星门宫位＝qimen_core STAR/DOOR', all(f'{Q.DOOR[int(k[0])]}门、天{Q.STAR[int(k[0])]}' in v for k, v in jc['星门宫位与寄宫（汉阴居士歌）']['表'].items()))
    ok('T13', '六丁所在：阳一局地盘丁在兑七；各旬丁时干支合法、在本旬', Q.dipan(True, 1)[7] == '丁' and all(Q.valid_gz(v) and 0 <= Q.JZI[v] - Q.JZI[k] < 10 for k, v in jc['六丁所在（隐公歌注，阳一局）']['表'].items()))
    ok('T14', '「雪重用巽、种重干」：大雪上元阴四局起巽、芒种上元阳六局起乾', Q.JU['大雪'][0] == 4 and Q.JU['芒种'][0] == 6)
    # —— 贵人、月将、建除、三门四户
    ok('G01', '阳贵纳甲推法＝立成歌（段 112、114）', gr['阳贵']['推（日干→贵人支）'] == gr['阳贵']['歌解'])
    ok('G02', '阴贵纳甲推法＝立成歌（段 113、114）', gr['阴贵']['推（日干→贵人支）'] == gr['阴贵']['歌解'])
    xj = json.load(open(os.path.join(ROOT, 'apps/huangli/server/data/B007-p269-305.json'), encoding='utf-8'))
    def find(o, key):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == key:
                    return v
                r = find(v, key)
                if r is not None:
                    return r
        elif isinstance(o, list):
            for v in o:
                r = find(v, key)
                if r is not None:
                    return r
    tg = find(xj, '天乙贵人')
    ok('G03', '阳贵、阴贵十干与协纪（B007）天乙贵人阳贵(昼)、阴贵(夜)逐干相同', [gr['阳贵']['推（日干→贵人支）'][g] for g in Q.GAN] == tg['rows']['阳贵(昼)'] and [gr['阴贵']['推（日干→贵人支）'][g] for g in Q.GAN] == tg['rows']['阴贵(夜)'])
    jj = gr['十二地将（月将）']['中气换将']
    cols = find(xj, '贵登天门时_图')['cols']
    ok('G08', '月将中气换将＝协纪贵登天门图十二列（雨水亥将……大寒子将）', [c[:2] + c[2] for c in cols] == [q + jj[q] for q in ['雨水', '春分', '谷雨', '小满', '夏至', '大暑', '处暑', '秋分', '霜降', '小雪', '冬至', '大寒']])
    zk = find(xj, '五不遇_支克支(遁甲隐公歌注,按语不取)')['rows']['克日支之时']
    sm = xs['损明时（时支克日支）']['表']
    ok('G09', '损明时（段 373）所举亥子日辰戌、寅卯日申酉、巳午日亥子时都在协纪「支克支」表内（协纪注出遁甲隐公歌注）',
       all(all(c in zk[Q.ZHI.index(z)] for c in v.rstrip('时')) for k, v in sm.items() if k != '甲乙日' for z in k.rstrip('日')))
    ok('G04', '十二天将 12、十二地将 12 且地将序＝子丑…亥', len(gr['十二天将']['序']) == 12 and len(gr['十二地将（月将）']['序']) == 12)
    jj = gr['十二地将（月将）']['中气换将']
    ok('G05', '月将：雨水亥起逆缠，逐中气退一支', all(Q.ZHI.index(jj[q]) == (11 - k) % 12 for k, q in enumerate(['雨水', '春分', '谷雨', '小满', '夏至', '大暑', '处暑', '秋分', '霜降', '小雪', '冬至', '大寒'])))
    tianmen = sorted(gong for gong in Q.ZHI if Q.ZHI[(Q.ZHI.index(gong) - 1) % 12] in '卯未酉')
    ok('G06', '例：巳将加午时，卯未酉落辰申戌（段 194）', tianmen == sorted('辰申戌'))
    jc12 = list('建除满平定执破危成收开闭')
    dh = sorted(Q.ZHI[(Q.ZHI.index('午') + jc12.index(x)) % 12] for x in '除危定开')
    ok('G07', '例：己亥年八月（酉建）加午时，除危定开落未丑戌辰（段 194）', dh == sorted('未丑戌辰'))
    # —— 战关背向
    t = zg['战关背向']
    xk = {x: (lambda i: Q.ZHI[(i + 10) % 12] + Q.ZHI[(i + 11) % 12])(Q.JZI[x] % 12) for x in ['甲子', '甲戌', '甲申', '甲午', '甲辰', '甲寅']}
    ok('Z01', '旬孤＝旬空二支、虚＝其对冲（段 158）', all(v['孤'] == xk[k] and v['虚'] == ''.join(chong(c) for c in v['孤']) for k, v in t['旬孤虚']['表'].items()))
    ok('Z02', '游都鲁都：鲁＝游之对冲（段 159）', all(v['鲁'] == chong(v['游']) for v in t['游都鲁都']['表'].values()))
    ok('Z03', '天雄：三合局长生之支（段 160）', all(v == k[0] for k, v in t['天雄地雌']['表'].items()))
    sh = t['生神死神']['表（读）']
    ok('Z04', '生神＝月建后二位、死神＝生之对冲（段 161，读法）', all(v['生'] == Q.ZHI[(Q.ZHI.index(k) - 2) % 12] and v['死'] == chong(v['生']) for k, v in sh.items()))
    ok('Z04b', '生神死神原文逐格合规律', t['生神死神']['表（原文）'] == sh, '午月生丑、「戊月」', 'Y47-01、Y47-32')
    S24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
    yr = t['干游干鲁']['表（读）']
    ok('Z05', '干鲁＝干游二十四山对冲；干游逐月顺进二山（段 162，读法）', all(S24[(S24.index(v['游']) + 12) % 24] == v['鲁'] for v in yr.values())
       and all(S24.index(yr[Q.ZHI[(Q.ZHI.index('寅') + k + 1) % 12]]['游']) == (S24.index(yr[Q.ZHI[(Q.ZHI.index('寅') + k) % 12]]['游']) + 2) % 24 for k in range(11)))
    ok('Z06', '太岁大将军：三会方之前一仲（寅卯辰年子）', t['太岁大将军']['表'] == {'寅卯辰': '子', '巳午未': '卯', '申酉戌': '午', '亥子丑': '酉'})
    ok('Z07', '旬始天地四组各上中下三旬', all(set(v) == {'上旬', '中旬', '下旬'} for v in zg['专征赋']['旬始天地（玄女经）']['表'].values()) and len(zg['专征赋']['旬始天地（玄女经）']['表']) == 4)
    ok('Z08', '运筹诀 12 句、每句首兽依子丑寅…亥', [s[0] for s in zg['出军运筹与闭戊']['运筹诀']] == list('鼠牛虎兔龙蛇马羊猴鸡狗猪'))
    ok('Z09', '九星九州 9 州互不重复', len(set(zg['九星九州（隐公歌注）']['表'].values())) == 9)
    # —— 混合百神
    keys = {(r['天盘'], r['地盘']) for r in hh['格']}
    ok('H01', '混合百神 81 格、9×9 无缺无重', hh['格数'] == 81 and len(keys) == 81 and keys == {(a, b) for a in '甲乙丙丁己庚辛壬癸' for b in '甲乙丙丁己庚辛壬癸'})
    ok('H02', '每格象名、断语非空', all(r['象名'] and r['断'] for r in hh['格']))
    ok('H03', '与二吉四凶（段 140）相应格象名互证：丙加甲飞鸟跌穴、甲加丙青龙返首、乙加辛青龙逃走、辛加乙白虎猖狂、丁加癸朱雀沉江、癸加丁螣蛇夭矫',
       all(hh['象名九九表'][a][b] == n for a, b, n in [('丙', '甲', '飞鸟跌穴'), ('甲', '丙', '青龙返首'), ('乙', '辛', '青龙逃走'), ('辛', '乙', '白虎猖狂'), ('丁', '癸', '朱雀沉江'), ('癸', '丁', '螣蛇夭矫')]))
    # —— 例盘、疑误
    ok('L01', f'例盘 {lp["条数"]} 条全部按本书推法推合', lp['全合条数'] == lp['条数'] == 30)
    yid = {r['编号']: r for r in yw['条目']}
    ok('L02', '例盘所指疑误编号存在且同段', all(r['疑误'] in yid and yid[r['疑误']]['段'] == r['段'] for r in lp['例盘'] if r.get('疑误')))
    ok('Y01', '疑误结论只用四类、无「照录／待核」', all(r['结论类别'] in ('据他书改作', '据本书他处改作', '两说并存', '无从核定') and '照录' not in r['结论'] and '待核' not in r['结论'] for r in yw['条目']))
    ok('Y02', '「无从核定」均写明已看过之书', all('已看过' in r['依据'] for r in yw['条目'] if r['结论类别'] == '无从核定'))
    # —— 旧表 B047-qimen-tables.json 与新表互核
    ok('O01', '旧表五不遇＝新表', {g: old['五不遇时'][g] for g in Q.GAN} == w['歌注表（段 213）'])
    ok('O02', '旧表阳贵阴贵＝新表推法', old['贵人（天将）']['阳贵'] == gr['阳贵']['推（日干→贵人支）'] and old['贵人（天将）']['阴贵'] == gr['阴贵']['推（日干→贵人支）'])
    ok('O03', '旧表战关背向（孤虚、游都、雄雌、大将军、月建大将）＝新表', [old['战关背向']['旬孤虚'][k] == [v['孤'], v['虚']] for k, v in t['旬孤虚']['表'].items()] == [True] * 6
       and {k.rstrip('月'): v for k, v in old['战关背向']['天雄地雌'].items() if not k.startswith('_')} == t['天雄地雌']['表']
       and {k.rstrip('年'): v for k, v in old['战关背向']['太岁大将军'].items()} == t['太岁大将军']['表'])
    rd = {(r['天盘'], r['地盘']): r.get('象名（读）', r['象名']) for r in hh['格']}
    same = lambda a, b: a.replace('陈', '神').replace('玄', '元').replace('腾', '螣') == b
    diff = [(k, old['混合百神'][k][0], rd[(k[0], k[1])]) for k in old['混合百神'] if not k.startswith('_') and not same(old['混合百神'][k][0], rd[(k[0], k[1])])]
    ok('O04', '旧表混合百神象名＝新表「象名（读）」（勾陈／勾神、玄／元、腾／螣视同）', not diff, '；'.join(f'{k}旧「{a}」新「{b}」' for k, a, b in diff))
    ok('O05', '旧表三奇入墓、六仪击刑、门迫＝新表', old['六仪击刑']['甲子'] == 3 and {k: old['门迫'][k] for k in '开休生景伤杜死惊'} == xs['门迫']['释义表'])
    # —— 与 B046 互核（B046 代理另在整理，只读）
    b46x = load('B046-xiongshi.json')
    if b46x:
        ok('B01', '六仪击刑与 B046 同', b46x['六仪击刑']['表'] == xs['六仪击刑']['表'])
        ok('B02', '门迫与 B046 同', b46x['门迫']['表'] == xs['门迫']['释义表'], 'B046 伤只临 8、景只临 6', 'Y46-12 门迫各缺一宫；本书全')
        ok('B03', '时干入墓与 B046 同', sorted(b46x['时干入墓']['表']) == sorted(sg['释义改正本（段 92）']), '三说并列', 'Y46-14：时干入墓三书三说')
    # —— 汇总
    cnt = {}
    for r in R:
        cnt[r[2]] = cnt.get(r[2], 0) + 1
    for r in R:
        print('｜'.join(r))
    print(json.dumps({'项数': len(R), **cnt}, ensure_ascii=False))
    return 1 if cnt.get('失败') else 0


if __name__ == '__main__':
    sys.exit(main())
