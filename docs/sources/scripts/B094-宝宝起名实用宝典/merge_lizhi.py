"""B094《宝宝起名实用宝典》全书例题合并表：把分在三处的五格例题与八字例题并成一份，并自检。

来源（原分段 JSON／脚本保留不动）：
- 第 1 章 16 例：docs/sources/data/B094-shili.json（主名 44 个、八字 16 例）
- 第 2–3 章例题：p041_p080.py 的 EXAMPLES（五格 14 个）、BAZI（八字 11 例）
- 第 4 章名人：docs/sources/data/B094-p081-p115-shici-mingren.json 的 wuge_examples（2 个）
输出：docs/sources/data/B094-lizhi-all.json
自检：五格按书中算法重算，只容许已知印误；格数五行按尾数，只容许已知标错；八字五行个数重算；
      统计书中「得令」说法与两种得令规则的吻合数；列出书中提到的格数及书的评语；
      若有 B092-81shu.json，附列本书例题人、地、总格在 B092 81 数表中的吉凶（同作者口径对照，只报告不断言）。
用法：python -X utf8 -I merge_lizhi.py [仓库根]
"""
import importlib.util, json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
D = ROOT / 'docs/sources/data'
HERE = pathlib.Path(__file__).resolve().parent
OUT = D / 'B094-lizhi-all.json'

GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
GAN_WX = dict(zip(GAN, '木木火火土土金金水水'))
ZHI_WX = dict(zip(ZHI, '水土木木土火火土金金土水'))
KEYS = ('tian', 'ren', 'di', 'zong')
CN = dict(zip('天人地总', KEYS))


def tail_wx(n):
    return '水木木火火土土金金水'[n % 10]


def wuge(sur, giv):
    """书 p053 算法＋第 1 章例题归纳：单姓天格＋1、复姓（含父母双姓）两姓相加；人格＝姓末＋名首；
    单名地格＋1、三字名地格取后两字；总格＝实画和；外格＝总−人＋假数个数。"""
    tian = sur[0] + 1 if len(sur) == 1 else sum(sur)
    di = giv[0] + 1 if len(giv) == 1 else sum(giv[-2:])
    zong = sum(sur) + sum(giv)
    ren = sur[-1] + giv[0]
    return {'tian': tian, 'ren': ren, 'di': di, 'zong': zong, 'wai': zong - ren + (len(sur) == 1) + (len(giv) == 1)}


def load_p041():
    spec = importlib.util.spec_from_file_location('p041_p080', HERE / 'p041_p080.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)  # 只取常量；该脚本的写文件在 __main__ 里，不会触发
    return m


# 十二长生：长生位与顺逆（阳干顺、阴干逆）；得令规则 A 取 长生/临官/帝旺（B092 第五章归纳口径）
CS_START = dict(zip(GAN, '亥午寅酉寅酉巳子申卯'))


def changsheng(gan, zhi):
    s, z = ZHI.index(CS_START[gan]), ZHI.index(zhi)
    return ((z - s) if GAN.index(gan) % 2 == 0 else (s - z)) % 12  # 0 长生 1 沐浴 2 冠带 3 临官 4 帝旺 …


def deling_a(gan, zhi):
    return changsheng(gan, zhi) in (0, 3, 4)


def deling_b(gan, zhi):
    return ZHI_WX[zhi] == GAN_WX[gan]


# 第 2–3 章八字例题中书明说「得令／不得令」的（None＝书只说旺弱，没说得令与否）
DELING_CH3 = {'霍丽至': False, '康楚明': False, '刘佳辉': False, '安净欣': False, '郝悦': None, '张正楷': None,
              '赵雪涵': None, '骆靖天': None, '陈邑宁': False, '徐立行': True, '宗义杰雄': False}
# 第 2–3 章书中旺衰结论归类（扶日元者归「弱」：霍丽至「不旺」要加强土、刘佳辉要加强火土）
CLASS_CH3 = {'霍丽至': '弱', '康楚明': '弱', '刘佳辉': '弱', '安净欣': '平衡', '郝悦': '旺', '张正楷': '旺', '赵雪涵': '旺',
             '骆靖天': '旺', '陈邑宁': '旺', '徐立行': '旺', '宗义杰雄': '旺'}
SHENG = {'木': '水', '火': '木', '土': '火', '金': '土', '水': '金'}  # 生我者


def class_ch1(s):
    s = s.split('→')[-1]
    return '弱' if '弱' in s else '平衡' if '平衡' in s else '旺'


def guess(deling, support):
    """整理者试拟（书未明说）：得令→旺；不得令时 生扶（同类＋生我，日干以外 7 字）≥4→旺，2–3→平衡，≤1→弱。"""
    return '旺' if deling or support >= 4 else '平衡' if support >= 2 else '弱'


PAGE_CH3 = {'霍丽至': 'p057–p058', '康楚明': 'p068–p069', '刘佳辉': 'p069–p070', '安净欣': 'p071–p072', '郝悦': 'p072–p073',
            '张正楷': 'p073', '赵雪涵': 'p073–p074', '骆靖天': 'p074–p075', '陈邑宁': 'p075–p076', '徐立行': 'p076–p077',
            '宗义杰雄': 'p078–p079'}
# 已知印误（书印 → 按书算法），与各分段稿疑点一致
MISPRINT = {('田阳', 'ren'): 23, ('田阳', 'zong'): 23, ('王历岳', 'di'): 15}
LABEL_ERR = {('田阳', 'zong'), ('赵雪涵', 'di'), ('宗义杰', 'tian'), ('宗义雄', 'tian')}

# 书中对格数的评语（第 1 章所有格标「吉」；第 3 章、第 4 章另有个别说法）
SHULI_TEXT = [
    (38, '中性', 'p070 刘佳辉总格'),
    (9, '图标「好」，正文说「中性」', 'p103–p104 林则徐天格'),
    (19, '图标「好」，正文说少年辛苦', 'p103–p104 林则徐地格'),
    (27, '图标「好」，正文说意志坚强、易受诽谤、尚可成功', 'p103–p104 林则徐总格'),
]
# 按目的推荐的数（p072–p077）
WX_SHU = {'土': [15, 25], '水': [29, 39], '金': [18, 37, 47], '木': [11, 21, 31, 41]}


def main():
    p041 = load_p041()
    shili = json.loads((D / 'B094-shili.json').read_text(encoding='utf-8'))['examples']
    ming = json.loads((D / 'B094-p081-p115-shici-mingren.json').read_text(encoding='utf-8'))['wuge_examples']

    wg = []
    for e in shili:
        for c in e['candidates']:
            wg.append({'name': c['name'], 'chapter': 1, 'example': e['no'], 'page': e['pdf'],
                       'surname': c['surname'], 'given': c['given'], 'book': c['book'], 'book_wx': c.get('book_wx', {}),
                       'chosen_group': e['chosen_pattern'] == [n for _, n in c['surname'] + c['given']]})
    for name, pg, x, m, book, lab in p041.EXAMPLES:
        sur, giv = name[:len(x)], name[len(x):]
        wg.append({'name': name, 'chapter': 2 if pg <= 56 else 3, 'example': None, 'page': f'p{pg:03d}',
                   'surname': [[a, b] for a, b in zip(sur, x)], 'given': [[a, b] for a, b in zip(giv, m)],
                   'book': dict(zip(KEYS + ('wai',), book)), 'book_wx': {CN[k]: v for k, v in lab.items()}})
    for c in ming:
        wg.append({'name': c['name'], 'chapter': 4, 'example': None, 'page': c['page'], 'surname': c['surname'],
                   'given': c['given'], 'book': c['book'], 'book_wx': {k: v for k, v in c.get('text_wuxing', {}).items()}})

    seen_mis, seen_lab = {}, set()
    for w in wg:
        sur, giv = [n for _, n in w['surname']], [n for _, n in w['given']]
        assert ''.join(ch for ch, _ in w['surname'] + w['given']) == w['name'], w['name']
        assert all(isinstance(n, int) and n > 0 for n in sur + giv), w['name']
        calc = wuge(sur, giv)
        w['computed'] = calc
        w['computed_wx'] = {k: tail_wx(v) for k, v in calc.items()}
        for k, v in w['book'].items():
            if v is None:
                continue
            if v != calc[k]:
                assert MISPRINT.get((w['name'], k)) == v, (w['name'], k, v, calc[k])
                seen_mis[(w['name'], k)] = (v, calc[k])
        for k, v in w['book_wx'].items():
            if v != tail_wx(w['book'].get(k) or calc[k]):
                seen_lab.add((w['name'], k))
    assert set(seen_mis) == set(MISPRINT), seen_mis
    assert seen_lab == LABEL_ERR, seen_lab

    bz = []
    for e in shili:
        bz.append({'name': e['chosen'], 'chapter': 1, 'example': e['no'], 'page': e['pdf'], 'gender': e['gender'],
                   'birth': e['birth'], 'bazi_book': e['bazi'], 'wx_count_book': e['wx_count'],
                   'deling_book': False if '不得令' in e['strength'] else (True if '得令' in e['strength'] else None),
                   'class_book': class_ch1(e['strength']),
                   'strength_book': e['strength'], 'favor_book': e['favor'],
                   'lunar_check': '月柱应为己酉（书作己卯）' if e['no'] == 1 else '合'})
    for name, pg, b, cnt, lunar in p041.BAZI:
        pillars = [b[i:i + 2] for i in range(0, 8, 2)]
        lp = [lunar[i:i + 2] for i in range(0, 8, 2)]
        diff = [f'{"年月日时"[i]}柱应为{lp[i]}（书作{pillars[i]}）' for i in range(4) if lp[i] != pillars[i]]
        bz.append({'name': name, 'chapter': 3, 'example': None, 'page': PAGE_CH3[name], 'bazi_book': pillars,
                   'wx_count_book': dict(zip('金木水火土', cnt)), 'deling_book': DELING_CH3[name], 'class_book': CLASS_CH3[name],
                   'lunar_check': '；'.join(diff) or '合'})
    stat = {'A': [0, 0], 'B': [0, 0], 'A或B': [0, 0]}
    for x in bz:
        p = x['bazi_book']
        assert len(p) == 4 and all(s[0] in GAN and s[1] in ZHI for s in p), x['name']
        cnt = {w: 0 for w in '金木水火土'}
        for s in p:
            cnt[GAN_WX[s[0]]] += 1
            cnt[ZHI_WX[s[1]]] += 1
        assert cnt == {w: x['wx_count_book'].get(w, 0) for w in cnt}, (x['name'], cnt, x['wx_count_book'])
        g, z = p[2][0], p[1][1]
        x['day_master'] = g + GAN_WX[g]
        x['changsheng'] = '长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养'.split()[changsheng(g, z)]
        x['deling_rule_a'], x['deling_rule_b'] = deling_a(g, z), deling_b(g, z)
        others = [p[0][0], p[0][1], p[1][0], p[1][1], p[2][1], p[3][0], p[3][1]]
        ow = [GAN_WX.get(c) or ZHI_WX[c] for c in others]
        x['support'] = sum(w in (GAN_WX[g], SHENG[GAN_WX[g]]) for w in ow)
        x['class_guess'] = guess(x['deling_rule_a'] or x['deling_rule_b'], x['support'])
        if x['deling_book'] is not None:
            for k, v in (('A', x['deling_rule_a']), ('B', x['deling_rule_b']), ('A或B', x['deling_rule_a'] or x['deling_rule_b'])):
                stat[k][0] += v == x['deling_book']
                stat[k][1] += 1

    hit = sum(x['class_guess'] == x['class_book'] for x in bz)
    miss_guess = [(x['name'], x['support'], x['class_book'], x['class_guess']) for x in bz if x['class_guess'] != x['class_book']]
    marks = {}
    f92 = D / 'B092-81shu.json'
    if f92.exists():
        marks = {s['n']: s['mark'] for s in json.loads(f92.read_text(encoding='utf-8'))['shu']}
    used = sorted({w['computed'][k] for w in wg for k in KEYS})
    not_ji = sorted({(w['name'], k, w['computed'][k], marks.get(w['computed'][k]))
                     for w in wg for k in ('ren', 'di', 'zong') if marks and marks.get(w['computed'][k]) != '○'})

    out = {
        'source': {'书名': '宝宝起名实用宝典', '著者': '毛上文、温芳 编著', '出版社': '气象出版社', '台账': 'B094',
                   '版权': '现代著作，有版权。本表只录姓名、笔画、格数、八字等事实属性与整理者概括，不录书中释义与数理判语原文。'},
        'pages': 'PDF p007–p020（第 1 章）、p053–p079（第 2–3 章）、p101–p104（第 4 章）',
        'stroke_basis': '书中自定的繁体（康熙）笔画并部首还原（p048–p049、p053–p054）：氵4、肉月6、左阝8、右阝7、辶7、忄4、王旁5、讠7、礻5，艹头按字 3/4/6/8 画，数字字按数（百6 千3 万15）。'
                        '十余字与康熙通行数不合（以4、历17、睿16、净10、龚23 等），照书录入。',
        'wuge_rule': '天＝单姓＋1／复姓（含父母双姓连用）两姓和；人＝姓末＋名首；地＝单名＋1／双名两字和／三字名取后两字；总＝实画和；外＝总−人＋假数个数（书只在 p053 两图例给外格）。格数五行按尾数 1·2 木、3·4 火、5·6 土、7·8 金、9·0 水。',
        'note': '合并自 B094-shili.json、p041_p080.py、B094-p081-p115-shici-mingren.json，原表保留。computed 为按书算法重算。'
                'deling_rule_a＝日干在月支十二长生为长生／临官／帝旺；deling_rule_b＝月支本气五行与日干同；二者都是整理者用来检验书中「得令」说法的规则，书未明说。'
                'b092_81_marks 为同作者 B092《五行起名详解》81 数表的标记（○吉 □半吉 ▲凶），本书无 81 数表。',
        'counts': {'wuge': len(wg), 'bazi': len(bz)},
        'wuge_examples': wg,
        'bazi_examples': bz,
        'deling_stat': {k: f'{a}/{n}' for k, (a, n) in stat.items()},
        'class_guess_rule': '整理者试拟（书未明说）：得令（规则 A 或 B）→旺；不得令时日干以外 7 字中同类＋生我 ≥4→旺，2–3→平衡，≤1→弱',
        'class_guess_stat': f'{hit}/{len(bz)}',
        'shuli_used': used,
        'shuli_text': [{'n': n, 'book': t, 'page': p} for n, t, p in SHULI_TEXT],
        'wx_recommend_numbers': WX_SHU,
        'b092_81_marks_of_used': {str(n): marks.get(n) for n in used} if marks else None,
        'renDiZong_not_ji_in_b092': [list(t) for t in not_ji],
    }
    assert len(wg) == 44 + 14 + 2 and len(bz) == 16 + 11
    assert stat['A或B'] == [23, 23] and hit == 23, (stat, hit)  # 归纳结论写在总纲里，数据变动须同步改文
    assert all(1 <= n <= 81 for n in used)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'写 {OUT.name}：五格例 {len(wg)} 个（第 1 章 44、第 2–3 章 14、第 4 章 2），八字例 {len(bz)} 个（第 1 章 16、第 3 章 11）')
    print('五格印误：', {f'{a}{k}': f'{v[0]}→{v[1]}' for (a, k), v in seen_mis.items()}, '；五行标错：', sorted(seen_lab))
    print('八字与 lunar-javascript 不合：', [(x['name'], x['lunar_check']) for x in bz if x['lunar_check'] != '合'])
    print('书中明说得令与否的例数及规则吻合：', out['deling_stat'])
    print('不合规则 A 的例：', [(x['name'], x['bazi_book'][2][0] + x['bazi_book'][1][1], x['changsheng'], x['deling_book'])
                           for x in bz if x['deling_book'] is not None and x['deling_rule_a'] != x['deling_book']])
    print(f'旺衰试拟规则与书中结论相合 {hit}/{len(bz)}；不合：', miss_guess)
    print('例题用到的格数：', used)
    if marks:
        print('人/地/总格在 B092 81 数表中非 ○ 的：', not_ji)
        print('天格在 B092 表中为凶（▲）的：', sorted({(w['name'], w['computed']['tian']) for w in wg if marks.get(w['computed']['tian']) == '▲'}))
    print('OK')


if __name__ == '__main__':
    main()
