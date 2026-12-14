"""B092《五行起名详解》全部机读表总自检（S1 页码、S4 人读版、S5 自检与他书互核、S9 引文长度）。

用法：python -X utf8 -I check_all.py [仓库根]
不改任何数据，只读并报告；断言失败即退出码非 0。各 build_*.py 自带的断言仍在各自脚本里，本脚本是全书汇总复核。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, pathlib, re, sys

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
J = lambda n: json.loads((DATA / n).read_text(encoding='utf-8'))
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
WX = '木火土金水'
WXG = dict(zip(GAN, '木木火火土土金金水水'))
WXZ = dict(zip(ZHI, '水土木木土火火土金金土水'))
TAIL = {1: '木', 2: '木', 3: '火', 4: '火', 5: '土', 6: '土', 7: '金', 8: '金', 9: '水', 0: '水'}
OK = []


def ok(msg):
    OK.append(msg)
    print('✓', msg)


# ---- S1／S2：页脚逐页看图结果（2026-12-14，s1_yejiao.py 拼图 10 张逐条看过） ----
def footer(p):
    if p <= 3 or p >= 225:
        return None            # 书名页、前言、数字图书馆附页：无页码
    if p <= 6:
        return ('目录', p - 3)  # 目录自编 1–3
    if p <= 184:
        return p - 6
    if p <= 223:
        return p - 5
    return 220                 # p224


def s1():
    seen = [footer(p) for p in range(1, 229)]
    body = [x for x in seen if isinstance(x, int)]
    assert len(body) == len(set(body)) == 218
    assert set(range(1, 221)) - set(body) == {179, 219}
    # 偶数页码印在左下、奇数页码印在右下：p184（178）与 p185（180）都在左下，p223（218）与 p224（220）都在左下，证明中间各缺一张奇数页
    ok('页脚：PDF 228 页＝无页码 7 页＋目录 3 页＋正文书页 218 页；书页 1–220 只缺 179、219，无重页')


# ---- S2：盘点第五节逐页覆盖表（2026-12-14 加） ----
def s2():
    md = (ROOT / 'docs/sources/books/B092.md').read_text(encoding='utf-8')
    rows = re.findall(r'^\| p(\d{3}) \| ([^|]+) \| ([^|]+) \|', md, re.M)
    pages = [int(p) for p, _, _ in rows]
    assert pages == list(range(1, 229)), '覆盖表页号不是 p001–p228 各一行'
    for p, sy, text in rows:
        f = footer(int(p))
        want = '附页' if int(p) >= 225 else ('—' if f is None or isinstance(f, tuple) else str(f))
        assert sy.strip() == want, (p, sy, want)
        assert '已录' in text or '无知识点' in text, (p, text[:30])
    miss = re.findall(r'^\| （无） \| (\d+) \| ([^|]+)\|', md, re.M)
    assert [int(m) for m, _ in miss] == [179, 219] and all('需补扫' in t for _, t in miss), miss
    n_kong = sum('已录' not in t for _, _, t in rows)
    ok(f'覆盖表：PDF 228 行不缺不重、书页栏与页脚换算一致；已录 {228 - n_kong}、无知识点附页 {n_kong}；原书缺书页 179、219 两行标「需补扫」；漏页 0')


# ---- S6：疑误表 books/B092/yiwu.md（2026-12-14 加） ----
YIWU_CLASS = [('据他书', '据他书'), ('据本书', '据本书他处'), ('据文意', '据本书他处'), ('据推算', '据推算'),
              ('两说并存', '两说并存'), ('无从核定', '无从核定'), ('照形核定', '看图照形定字'), ('核定不误', '核定不误')]


def s6():
    t = (ROOT / 'docs/sources/books/B092/yiwu.md').read_text(encoding='utf-8')
    rows = re.findall(r'^\| (Y\d{3}) \|.*\| ([^|]+) \|$', t, re.M)
    assert [r[0] for r in rows] == [f'Y{i:03d}' for i in range(1, 119)], '编号不连续'
    cnt = {}
    for no, concl in rows:
        assert not re.search(r'待核|待人工|照录待|^\s*$', concl), (no, concl[:30])
        first = re.search(r'\*\*([^*]+)\*\*', concl)
        assert first, (no, '结论无粗体类别')
        k = next((v for pre, v in YIWU_CLASS if first.group(1).startswith(pre)), None)
        assert k, (no, first.group(1))
        if k == '无从核定' and no not in ('Y002', 'Y003'):
            assert re.search(r'已看|已收|B0\d\d|书未|不可补', concl), (no, '无从核定未写看过哪些书')
        cnt[k] = cnt.get(k, 0) + 1
    ok(f'疑误表：Y001–Y118 共 {len(rows)} 条，每条有结论类别 {cnt}')
    return cnt


# ---- S5 各表 ----
def c81():
    d = J('B092-81shu.json')
    s = d['shu']
    assert [x['n'] for x in s] == list(range(1, 82))
    lv = {'○': '吉', '□': '半吉', '▲': '凶'}
    for x in s:
        assert lv[x['mark']] == x['level'] and x['wuxing_by_digit'] == TAIL[x['n'] % 10], x
    cnt = {k: sum(x['level'] == k for x in s) for k in ('吉', '半吉', '凶')}
    assert cnt == d['count'] == {'吉': 34, '半吉': 23, '凶': 24}
    ok(f'81 数：81 格，标记与等级一一对应，尾数五行全合，计数 {cnt}')
    return {x['n']: x['level'] for x in s}


def cganzhi():
    g = J('B092-p001-p040-ganzhi.json')
    jz = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
    assert g['jiazi'] == jz
    for k, v in g['gan'].items():
        assert v['wuxing'] == WXG[k] and v['yinyang'] == ('阳' if GAN.index(k) % 2 == 0 else '阴') and v['xu'] == GAN.index(k) + 1
    for k, v in g['zhi'].items():
        assert v['wuxing'] == WXZ[k] and v['yinyang'] == ('阳' if ZHI.index(k) % 2 == 0 else '阴') and v['xu'] == ZHI.index(k) + 1
    assert g['gan_he'] == {'甲己': '土', '乙庚': '金', '丙辛': '水', '丁壬': '木', '戊癸': '火'}
    assert set(g['zhi_liuhe']) == {'子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'}
    chong6 = {'子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'}
    lack = chong6 - set(g['zhi_chong_book'])
    assert set(g['zhi_chong_book']) < chong6 and lack == {'卯酉'}
    assert g['zhi_sanhe'] == {'申子辰': '水', '寅午戌': '火', '亥卯未': '木', '巳酉丑': '金'}
    # 十二长生：阳干顺行、阴干逆行；长生位 甲亥 丙寅 戊寅 庚巳 壬申／乙午 丁酉 己酉 辛子 癸卯（火土同宫）
    STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养']
    start = dict(zip(GAN, '亥午寅酉寅酉巳子申卯'))
    for gan, row in g['changsheng'].items():
        step = 1 if GAN.index(gan) % 2 == 0 else -1
        z0 = ZHI.index(start[gan])
        assert [row[s] for s in STAGES] == [ZHI[(z0 + step * i) % 12] for i in range(12)], gan
    # 旺相休囚死：当令旺，令生者相，生令者休，克令者囚，令克者死
    sheng = {WX[i]: WX[(i + 1) % 5] for i in range(5)}
    ke = {WX[i]: WX[(i + 2) % 5] for i in range(5)}
    ling = {'春': '木', '夏': '火', '四季末': '土', '秋': '金', '冬': '水'}
    w = g['wang_xiang_xiu_qiu_si']
    for wx in WX:
        for st, rel in (('旺', lambda a, b: a == b), ('相', lambda a, b: sheng[b] == a), ('休', lambda a, b: sheng[a] == b),
                        ('囚', lambda a, b: ke[a] == b), ('死', lambda a, b: ke[b] == a)):
            assert rel(wx, ling[w[st][wx]]), (st, wx)
    # 纳音：五行按「干支数和 49 减余」推（B007 协纪口径），名称与 B007、B094 互核
    nawx = {}
    for i in range(0, 60, 2):
        a, b = jz[i], jz[i + 1]
        assert g['nayin'][a] == g['nayin'][b] and g['nayin_wuxing'][a] == g['nayin'][a][-1]
        nawx[a] = g['nayin'][a]
    b007 = {r['干支'][:2]: r['纳音'] for t in J('B007-p041-077.json')['tables'] if t.get('table') == '六十甲子纳音' for r in t['rows']}
    b094 = {r['pair'][0]: r['nayin'] for r in J('B094-p030-p040-ganzhi.json')['nayin']}
    assert len(b007) == len(b094) == 30
    d7 = {k: (v, b007[k]) for k, v in nawx.items() if v != b007[k]}
    d94 = {k: (v, b094[k]) for k, v in nawx.items() if v != b094[k]}
    assert all(v[0][-1] == v[1][-1] for v in d7.values()) and all(v[0][-1] == v[1][-1] for v in d94.values())  # 五行字全同
    ok(f'干支：六十甲子、干支五行阴阳、五合、六合、三合全合；地支相冲只印五对，缺 {lack}；十二长生 10 干×12 位按顺逆推全合；旺相休囚死 25 格按生克推全合')
    ok(f'纳音：30 组五行与 B007《协纪》、B094 全同；名称与 B007 不同 {len(d7)} 处 {d7}；与 B094 不同 {len(d94)} 处 {d94}')
    return d7, d94


def wuge(sur, giv):
    s = [n for _, n in sur]
    m = [n for _, n in giv]
    tian = s[0] + s[1] if len(s) == 2 else s[0] + 1
    ren = s[-1] + m[0]
    di = m[0] + m[1] if len(m) == 2 else m[0] + 1
    zong = sum(s) + sum(m)
    wai = zong - ren + (len(s) == 1) + (len(m) == 1)
    return {'tian': tian, 'ren': ren, 'di': di, 'zong': zong, 'wai': wai}


def cwuge(lv81):
    d = J('B092-wuge-lizi.json')
    ex = d['examples']
    assert len(ex) == 97 and d['counts'] == {'第三、四章例解': 3, '第五章候选': 42, '第五章同笔画名': 48, '第八章名作': 4}
    bad = []
    mk = {'吉': '○', '半吉': '□', '凶': '▲'}
    for e in ex:
        c = wuge(e['surname'], e['given'])
        assert c == e['computed'], (e['name'], c, e['computed'])
        for k, v in e.get('book', {}).items():
            if v != c[k]:
                bad.append((e['name'], k, v, c[k]))
        for k, v in c.items():
            n = (v - 1) % 80 + 1 if v > 81 else v
            assert e['wuxing'][k] == TAIL[v % 10] and e['mark81'][k] == mk[lv81[n]], (e['name'], k)
        if e['kind'].startswith('第五章'):
            assert all(e['mark81'][k] == '○' for k in ('ren', 'di', 'zong')), e['name']
    assert not bad, bad
    lab = [(e['name'], k, v) for e in ex for k, v in e.get('label', {}).items() if v and v[0] in WX and v[0] != e['wuxing'][k]]
    assert len(lab) == 2, lab
    m = J('B092-p121-p160-mingzhu-wuge.json')['examples']
    for e in m:
        c = wuge(e['surname'], e['given'])
        assert all(c[k] == v for k, v in e['book'].items()), e['name']
    ok(f'五格：97 例按书公式重算（含外格、四字名）书中格数全合；格数五行、81 标记全合；第五章 90 名人地总全 ○；格旁五行印误 {len(lab)} 处（已登记）；名作 3 例重算全合')


def czi():
    z = J('B092-zi-all.json')['zi']
    zs = [x['zi'] for x in z]
    assert len(z) == 465 and len(set(zs)) == 465 and all(len(c) == 1 for c in zs)
    nb = 0
    for x in z:
        for w in x.get('wuxing_book', []):
            assert all(c in WX for c in w['wuxing'].split('+'))  # 凯：木+土 两行并记
        for b in x.get('bihua_book', []):
            assert isinstance(b['bihua'], int) and b['bihua'] > 0
            nb += 1
    zw = J('B092-zi-wuxing.json')
    assert len(zw['zi']) == 147 and all(all(c in WX for c in x['wuxing'].split('+')) for x in zw['zi'])
    assert set(v[-1] for v in zw['pang_rule'].values()) == set(WX)
    assert set(zw['bushou_bihua']) == set(WX)
    assert len(zw['bixing_gejue']) == 30
    ok(f'用字：合表 465 字不重、单字、五行合法；偏旁字例 147 字、偏旁规则 10 条覆盖五行、部首表五行齐、笔形歌诀 30 条')


def cxing():
    x = J('B092-xingshi-duyin.json')['entries']
    assert len(x) == 42
    py = re.compile(r"^[a-zü āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ’']+")
    for e in x:
        for r in e['读音']:
            assert py.match(r['拼音']), e
        assert [int(p[1:]) - 6 for p in e['页']] == e['书页'], e['姓']
        assert e['类别'] in ('异读', '一字多姓', '注音'), e
    d = J('B092-desheng.json')
    assert d['huangdi_12_xing'] == ['姬', '酉', '祁', '己', '滕', '箴', '任', '荀', '僖', '姞', '儇', '依']
    assert len(d['huangdi_sons']) == 14 and len(d['lineages']) == 25
    seq = [r['德'] for r in d['shijing_wude']]
    assert seq == [WX[i % 5] for i in range(12)]  # 《世经》五德相生
    l = J('B092-xingshi-liebiao.json')
    n = sum(len(c['姓']) for c in l['xiyou_xing']['by_class'])
    ok(f'姓氏：读音 42 条拼音合法、页码＝PDF−6；黄帝十二姓与《国语》同；十四子、谱系 25；《世经》五德 12 位按木火土金水相生；姓氏列举表稀有姓 19 类 {n} 字')
    # 与 B096 新百家姓 400 互核：读音表里的姓在 400 名内的
    b96 = {e['姓'] for e in J('B096-baijiaxing.json')['entries']}
    inn = [e['姓'] for e in x if e['姓'] in b96]
    ok(f'读音表 42 姓中 {len(inn)} 个在 B096《起名指南》新百家姓 400 名内：{"".join(inn)}')


def c81_other(lv81):
    b95 = {r['数']: r for r in J('B095-81shu-full.json')['numbers']}
    norm = lambda s: {'半吉半凶': '半吉'}.get(s, s)
    same_x = [n for n in range(1, 82) if norm(b95[n]['详解_书页73起']) == lv81[n]]
    same_s = [n for n in range(1, 82) if norm(b95[n]['三类表_书页44']) == lv81[n]]
    b93 = {r['数']: r['倾向（整理者归纳）'] for r in J('B093-81shu.json')['numbers']}
    m93 = {'偏吉': '吉', '偏凶': '凶', '吉凶参半': '半吉'}
    cmp93 = [n for n in range(1, 82) if b93.get(n)]
    same93 = [n for n in cmp93 if m93[b93[n]] == lv81[n]]
    diff_x = [n for n in range(1, 82) if n not in same_x]
    ok(f'81 数他书互核：B095 逐数详解同级 {len(same_x)}/81（不同 {diff_x}）；B095 三类表同级 {len(same_s)}/81；B093（无等级，整理者倾向）可比 {len(cmp93)} 数中同向 {len(same93)}')
    return diff_x


def ctxt():
    fs = sorted(DATA.glob('B092-*.json'))
    miss = [f.name for f in fs if not f.with_suffix('.txt').exists()]
    assert not miss, miss
    ok(f'人读版：{len(fs)} 份 JSON 都有同名 .txt')


def s9():
    """现代著作：找知识稿与数据里引号内超过 30 字的连续引文，列出供人工复看。"""
    files = sorted((ROOT / 'docs/knowledge/qiming').glob('B092*')) + sorted((ROOT / 'docs/knowledge/qiming/B092').glob('*.md'))
    files = [f for f in files if f.is_file()] + sorted(DATA.glob('B092-*.json'))
    long_q = []
    for f in files:
        for m in re.finditer(r'[「“]([^」”]{31,})[」”]', f.read_text(encoding='utf-8')):
            long_q.append((f.name, len(m.group(1)), m.group(1)[:24]))
    print(f'  S9：引号内超过 30 字的连续引文 {len(long_q)} 处')
    for x in long_q:
        print('   ', x)
    return long_q


def main():
    s1()
    s2()
    s6()
    lv81 = c81()
    cganzhi()
    cwuge(lv81)
    czi()
    cxing()
    c81_other(lv81)
    ctxt()
    s9()
    print(f'共 {len(OK)} 组检查通过')


if __name__ == '__main__':
    main()
