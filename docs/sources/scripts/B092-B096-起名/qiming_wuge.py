"""起名五格合编（B092《五行起名详解》＋B093《姓名判断术批判》＋B094《宝宝起名实用宝典》）：生成兼自检。

创始人 2026-12-07 决定：三本书五格算法合成一套；81 数等级只用 B092。
用法：python -X utf8 -I qiming_wuge.py [仓库根]
- 读 docs/sources/data/ 下 B092-81shu、B092-wuge-lizi、B093-81shu、B093-sancai、B094-lizhi-all；
- 写 docs/sources/data/qiming-wuge.json；
- 断言：81 数 1–81 齐全且 B092 等级 34／23／24；三才 125 组齐全；回验集逐例按统一算法重算，
  不合处必须恰好等于下面 KNOWN 白名单（书误或口径分歧），多一条少一条都报错。
"""
import collections, itertools, json, pathlib, sys

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
load = lambda n: json.loads((DATA / n).read_text(encoding='utf-8'))
GE = ('tian', 'ren', 'di', 'wai', 'zong')
GE_ZH = dict(tian='天格', ren='人格', di='地格', wai='外格', zong='总格')
WUXING = '木火土金水'
WX = dict(zip('1234567890', '木木火火土土金金水水'))
SHENG = dict(zip(WUXING, '火土金水木'))   # 木生火……
KE = dict(zip(WUXING, '土水火木金'))      # 木克土……


# ---------------- 统一算法 ----------------
def wuge(s, g, sanzi='B092', fuxing_danming_wai='通式'):
    """s：姓各字笔画（1 或 2 个；父母双姓连用按 2 个）；g：名各字笔画（1–3 个）。笔画须已按统一口径取好。
    sanzi：单姓三字名用 'B092'（默认，前二后二）或 'B094'（地格取名后两字）。
    fuxing_danming_wai：复姓单名外格用 '通式'（默认，总−人＋1）或 'B093'（姓首＋名，p183 司马光例）。"""
    assert len(s) in (1, 2) and 1 <= len(g) <= 3 and len(s) + len(g) <= 4, '只支持 2–4 字姓名'
    zong = sum(s) + sum(g)
    if len(g) == 3:
        assert len(s) == 1, '复姓三字名三书都没有'
        if sanzi == 'B094':  # B094 p016 程清晨原；外格书未列，按通式推（天格补了 1）
            ren = s[0] + g[0]
            return dict(tian=s[0] + 1, ren=ren, di=g[1] + g[2], wai=zong - ren + 1, zong=zong)
        s, g = [s[0], g[0]], g[1:]  # B092 p074 熊恩宇泽：前两字当复姓、后两字当双名
    tian = s[0] + 1 if len(s) == 1 else s[0] + s[1]
    ren = s[-1] + g[0]
    di = g[0] + 1 if len(g) == 1 else g[0] + g[1]
    wai = zong - ren + (len(s) == 1) + (len(g) == 1)  # 补了几个 1 就加几（单姓单名恒为 2）
    if len(s) == 2 and len(g) == 1 and fuxing_danming_wai == 'B093':
        wai = s[0] + g[0]
    return dict(tian=tian, ren=ren, di=di, wai=wai, zong=zong)


def wrap(n):
    """超过 81：B092 除 80 取余（余 0 按 80；书例 161→1）。B093 减 80 再查，只在 161、241… 得 81 而非 1，两数 B092 同为吉。"""
    return n if n <= 81 else (n - 1) % 80 + 1


wx = lambda n: WX[str(n % 10)]
yy = lambda n: '阳' if n % 2 else '阴'


def rel(a, b, na, nb):
    if a == b:
        return '比和'
    if SHENG[a] == b:
        return f'{na}生{nb}'
    if SHENG[b] == a:
        return f'{nb}生{na}'
    return f'{na}克{nb}' if KE[a] == b else f'{nb}克{na}'


# ---------------- 笔画口径 ----------------
PIANPANG = [  # 偏旁, 本字, 画, B092, B093, B094, 说明
    ('氵', '水', 4, '实例（江 7、涵 12、潼 16）', '表列', '表列', ''),
    ('扌', '手', 4, '未见', '表列', '未见', '只 B093 列；与还原本字原则一致，无相反说法'),
    ('忄', '心', 4, '实例（恒 10、愉 13、悦 11）', '表列', '表列', ''),
    ('犭', '犬', 4, '未见', '表列', '未见', '只 B093 列；无相反说法'),
    ('礻', '示', 5, '实例（祺 13）', '表列', '表列', ''),
    ('王（斜玉旁）', '玉', 5, '实例（琳 13、钰 13）', '表列', '表列', '只指作偏旁的斜玉；「王」字本身 4 画'),
    ('衤', '衣', 6, '未见', '表列', '未见', '只 B093 列；无相反说法'),
    ('艹', '艸', 6, '明文四种 3／4／6／8；实例 6（董 15、蕾 19、艺 21）', '表列 6', '明文四种 3／4／6／8', '见 stroke_rule.aicao'),
    ('阝（在左）', '阜', 8, '实例（阳 17、陆 16）', '表列', '表列', ''),
    ('阝（在右）', '邑', 7, '实例（郑 19、郭 15）', '表列', '表列', ''),
    ('辶', '辵', 7, '实例（远 17、达 16）', '表列（偏旁字形漏印，推测为辶）', '表列', ''),
    ('月（肉月）', '肉', 6, '未见', '表列：与肉有关作 6，否则按月 4', '表列「肉月 6」', '见 stroke_rule.yue'),
    ('灬', '火', 4, '实例（熊 14）', '未列', '未列', '只 B092 实例；无相反说法'),
    ('讠', '言', 7, '未见', '未列', '表列', '换成繁体后本来就是「言」，列出只为提醒'),
]
NUM_CHARS = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10}

# ---------------- 回验白名单：(书, 姓名, 项) -> (类别, 说明) ----------------
KNOWN = {
    ('B092', '程善慈', 'wx.ren'): ('书误', '人格 24 尾数 4 属火，书标「土」；同书例三 24 标火（B092 p065）'),
    ('B092', '关烨新', 'wx.ren'): ('书误', '人格 35 属土，书标「木」（B092 p066）'),
    ('B093', '司马光', 'wai'): ('口径分歧', '复姓单名外格：B093 p183 作姓首＋名＝5＋6＝11；合编按 B092、B094 通式 总−人＋1＝6。按 B093 备选算法吻合'),
    ('B094', '田阳', 'ren'): ('书误', '田 5＋阳 17＝22，书印 23（B094 p008）'),
    ('B094', '田阳', 'zong'): ('书误', '总格 22，书印 23；地格书缺印'),
    ('B094', '田阳', 'wx.ren'): ('书误', '书标火，与其印误的 23 一致；正确 22 属木'),
    ('B094', '田阳', 'wx.zong'): ('书误', '书标水；印误 23 也应属火，正确 22 属木'),
    ('B094', '王历岳', 'di'): ('书误', '历 17＋岳 8＝25，书印 15（B094 p011–p012）'),
    ('B094', '程清晨原', 'tian'): ('口径分歧', '单姓三字名：B094 天＝姓＋1＝13；合编默认 B092 前二后二，天＝程＋清＝24。按 B094 备选算法吻合'),
    ('B094', '程清晨原', 'ren'): ('口径分歧', '单姓三字名：B094 人＝姓＋名1＝24；合编默认人＝清＋晨＝23。按 B094 备选算法吻合'),
    ('B094', '赵雪涵', 'wx.di'): ('书误', '地格 23 属火，书标木（B094 p074）'),
    ('B094', '宗义杰', 'wx.tian'): ('书误', '天格 9 属水，书标木（B094 p079）'),
    ('B094', '宗义雄', 'wx.tian'): ('书误', '天格 9 属水，书标木（B094 p079）'),
}
# B092 第八章名作格旁吉凶字与 B092 自己 81 数表不一（只记，不改等级）
KNOWN_LEVEL = {
    ('林黛玉', 'tian'): '天格 9 表列半吉，第八章标「凶」（B092 p122）',
    ('林黛玉', 'zong'): '总格 30 表列半吉，第八章标「半凶」（B092 p122）',
}

# B093 书中人名例（笔画照书，事实数据；页为 PDF 页）
B093_CASES = [
    ('朱元璋', 'p146', [('朱', 6)], [('元', 4), ('璋', 16)], dict(tian=7, ren=10, di=20, wai=17, zong=26), dict(tian='金', ren='水', di='水', wai='金', zong='土'), ''),
    ('司马相如', 'p146', [('司', 5), ('马', 10)], [('相', 9), ('如', 6)], dict(tian=15, ren=19, di=15, wai=11, zong=30), dict(tian='土', ren='水', di='土', wai='木', zong='水'), ''),
    ('王政君', 'p148', [('王', 4)], [('政', 8), ('君', 7)], dict(zong=19), {}, '政书作 8，统一口径（康熙，攵属攴部）为 9'),
    ('岳飞', 'p172', [('岳', 8)], [('飞', 9)], dict(ren=17), {}, '书用「岳」不改「嶽」'),
    ('史可法', 'p172', [('史', 5)], [('可', 5), ('法', 9)], dict(ren=10), {}, '本页只验人格，与法几画无关'),
    ('朱温', 'p178', [('朱', 6)], [('温', 13)], dict(di=14), {}, ''),
    ('白居易', 'p178', [('白', 5)], [('居', 8), ('易', 8)], dict(di=16), {}, ''),
    ('司马穰苴', 'p178', [('司', 5), ('马', 10)], [('穰', 22), ('苴', 11)], dict(di=33), {}, ''),
    ('项籍', 'p183', [('项', 12)], [('籍', 20)], dict(wai=2), {}, ''),
    ('史可法', 'p183', [('史', 5)], [('可', 5), ('法', 8)], dict(wai=9), {}, '法本页作 8、p214 作 9；统一口径为 9（氵还原 4）'),
    ('司马光', 'p183', [('司', 5), ('马', 10)], [('光', 6)], dict(wai=11), {}, ''),
    ('长孙无忌', 'p183', [('长', 8), ('孙', 10)], [('无', 12), ('忌', 7)], dict(wai=15), {}, ''),
    ('洪秀全', 'p188', [('洪', 10)], [('秀', 8), ('全', 6)], dict(tian=11, ren=18, di=14, wai=7, zong=24), dict(tian='木', ren='金', di='火', wai='金', zong='火'), '秀书作 8，康熙为 7'),
    ('梁启超', 'p203', [('梁', 11)], [('启', 11), ('超', 12)], dict(tian=12, ren=22, di=23, wai=13, zong=34), {}, '书中五格图格名、五行标注有误，以正文格数为准'),
    ('袁世凯', 'p208–p209', [('袁', 10)], [('世', 5), ('凯', 12)], dict(tian=11, ren=15, di=17, wai=13, zong=27), {}, ''),
    ('山口百惠', 'p215', [('山', 3), ('口', 3)], [('百', 6), ('惠', 12)], dict(tian=6, ren=9, di=18, wai=15, zong=24), {}, '日本复姓双名'),
    ('史可法', 'p214', [('史', 5)], [('可', 5), ('法', 9)], dict(di=14, zong=19), {}, ''),
]


def check_case(book, name, page, kind, sur, giv, bk, bwx, note):
    s, g = [x[1] for x in sur], [x[1] for x in giv]
    c = wuge(s, g)
    diffs = [k for k, v in bk.items() if v is not None and v != c[k]]
    diffs += ['wx.' + k for k, v in bwx.items() if v and v != wx(c[k])]
    rec = dict(书=book, 姓名=name, 页=page, 类=kind, 姓=sur, 名=giv,
               书中格数={GE_ZH[k]: bk.get(k) for k in GE if bk.get(k) is not None},
               书中五行={GE_ZH[k]: v for k, v in bwx.items() if v},
               统一算法={GE_ZH[k]: c[k] for k in GE}, 结果='吻合' if not diffs else '不合')
    if diffs:
        rec['不合'] = []
        for d in diffs:
            cat, why = KNOWN.get((book, name, d), ('未知', ''))
            rec['不合'].append(dict(项=('五行·' + GE_ZH[d[3:]]) if d.startswith('wx.') else GE_ZH[d], 类别=cat, 说明=why))
    if note:
        rec['备注'] = note
    return rec, {(book, name, d) for d in diffs}


def main():
    b92 = load('B092-81shu.json')
    b93 = load('B093-81shu.json')
    sc93 = load('B093-sancai.json')
    lz92 = load('B092-wuge-lizi.json')['examples']
    lz94 = load('B094-lizhi-all.json')['wuge_examples']

    # ---- 81 数 ----
    n93 = {x['数']: x for x in b93['numbers']}
    shu81 = []
    for x in b92['shu']:
        y = n93[x['n']]
        shu81.append(dict(
            数=x['n'], 尾数五行=wx(x['n']), 阴阳=yy(x['n']),
            B092标记=x['mark'], B092等级=x['level'], B092数名=x['name'], B092要点=x['keywords'], B092页=x['page'],
            B093要点男=y['总格要点·男'], B093要点女=y['总格要点·女'], B093倾向_整理者归纳=y['倾向（整理者归纳）'],
            B093页=y['总格页']))
    assert [r['数'] for r in shu81] == list(range(1, 82)), '81 数不齐'
    cnt = collections.Counter(r['B092等级'] for r in shu81)
    assert cnt == {'吉': 34, '半吉': 23, '凶': 24}, cnt
    assert all(r['尾数五行'] == x['wuxing_by_digit'] for r, x in zip(shu81, b92['shu']))
    assert all(r['B093要点男'] for r in shu81 if r['数'] >= 3) and shu81[0]['B093要点男'] is None  # B093 总格从 3 画起
    level = {r['数']: r['B092等级'] for r in shu81}
    mark = {r['数']: r['B092标记'] for r in shu81}

    # ---- 超 81 ----
    assert wrap(81) == 81 and wrap(82) == 2 and wrap(93) == 13 and wrap(160) == 80 and wrap(161) == 1 and wrap(162) == 2
    for n in range(82, 400):  # B092 除 80 取余（余 0 按 80）对照 B093 反复减 80
        m = n
        while m > 81:
            m -= 80
        assert wrap(n) == (n % 80 or 80) and (m == wrap(n) or (m, wrap(n)) == (81, 1)), n
    assert level[81] == level[1] == '吉'  # 161、241…：B092 得 1、B093 得 81，等级相同

    # ---- 三才 125 ----
    cg = {x['pair']: x for x in sc93['chenggong_tian_ren']}
    jc = {x['pair']: x for x in sc93['jichu_ren_di']}
    assert len(cg) == len(jc) == 25
    sancai = []
    for t, r, d in itertools.product(WUXING, repeat=3):
        sancai.append(dict(天人地=t + r + d, 天=t, 人=r, 地=d, 天人关系=rel(t, r, '天', '人'), 人地关系=rel(r, d, '人', '地'),
                           参考_B093成功运=dict(等级=cg[t + r]['jx'], 要点=cg[t + r]['kw'], 页=f"p{cg[t + r]['page']}"),
                           参考_B093基础运=dict(等级=jc[r + d]['jx'], 要点=jc[r + d]['kw'], 页=f"p{jc[r + d]['page']}")))
    assert len(sancai) == 125 and len({x['天人地'] for x in sancai}) == 125

    # ---- 回验 ----
    recs, seen = [], set()
    for e in lz92:
        bk = e.get('book') or {}
        bwx = {k: v[0] for k, v in (e.get('label') or {}).items() if v and v[0] in WUXING}
        note = '' if bk else '同笔画替代名：书不单列格数，只验人格、地格、总格是否全为 B092 吉数'
        rec, d = check_case('B092', e['name'], e['page'], e['kind'], e['surname'], e['given'], bk, bwx, note)
        c = wuge([x[1] for x in e['surname']], [x[1] for x in e['given']])
        if e['kind'].startswith('第五章'):  # B092 第五章 90 名：人、地、总格全为 ○
            assert all(mark[wrap(c[k])] == '○' for k in ('ren', 'di', 'zong')), e['name']
        lab = e.get('label') or {}
        for k, v in lab.items():
            if e['kind'] == '第八章名作':
                want = {'吉': '吉', '半吉': '半吉', '凶': '凶'}.get(v)
                if want != level[wrap(c[k])]:
                    assert (e['name'], k) in KNOWN_LEVEL, (e['name'], k, v)
                    rec.setdefault('81数标注', []).append(KNOWN_LEVEL[(e['name'], k)])
            elif v:  # 第三至五章：格旁写「吉」恰为 ○ 数
                assert ('吉' in v) == (mark[wrap(c[k])] == '○'), (e['name'], k, v)
        recs.append(rec); seen |= d
    for e in lz94:
        bwx = {k: v for k, v in (e.get('book_wx') or {}).items() if v}
        rec, d = check_case('B094', e['name'], e['page'], f"第 {e['chapter']} 章", e['surname'], e['given'], e['book'], bwx, '')
        recs.append(rec); seen |= d
    for name, page, sur, giv, bk, bwx, note in B093_CASES:
        rec, d = check_case('B093', name, page, '书中人名例', [list(x) for x in sur], [list(x) for x in giv], bk, bwx, note)
        recs.append(rec); seen |= d
    assert seen == set(KNOWN), ('不合与白名单不一致', sorted(seen ^ set(KNOWN)))
    # 口径分歧两例按备选算法应吻合
    assert wuge([12], [12, 11, 10], sanzi='B094') == dict(tian=13, ren=24, di=21, wai=22, zong=45)
    assert wuge([5, 10], [6], fuxing_danming_wai='B093')['wai'] == 11
    by_book = collections.Counter(r['书'] for r in recs)
    assert by_book == {'B092': 97, 'B094': 60, 'B093': 17}, by_book

    # 同字异值（三书例名合看）
    zi = collections.defaultdict(set)
    for r in recs:
        for ch, n in r['姓'] + r['名']:
            zi[ch].add((n, r['书']))
    diff = {ch: sorted(v) for ch, v in zi.items() if len({n for n, _ in v}) > 1}

    out = dict(
        source=[
            dict(台账='B092', 书名='五行起名详解', 著者='毛上文、温芳 编著', 出版='气象出版社（数字图书馆信息页 2011.01）', 页='五格、81 数 PDF p043–p052；例名 p045、p064–p079、p118–p129'),
            dict(台账='B093', 书名='姓名判断术批判', 著者='碧耕耘 编著', 出版='旅游教育出版社（信息页 1993.11）', 页='笔画、公式 PDF p145–p147、p183；81 数 p148–p172；成功运、基础运 p188–p193；例名 p146–p215'),
            dict(台账='B094', 书名='宝宝起名实用宝典', 著者='毛上文、温芳 编著', 出版='气象出版社（信息页 2009.01）', 页='笔画、公式 PDF p048–p049、p053–p054；例名 p007–p020、p053–p079、p101–p104'),
        ],
        decision=dict(日期='2026-12-07', 人='创始人',
                      原话='能放心编程的核心只有五格，三本书算法一致，那就把这三本书合并成一本。81 数只有《五行起名详解》一套等级是完整的，那就用这一本当 81 数。'),
        note=('AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。由 docs/sources/scripts/B092-B096-起名/qiming_wuge.py 生成，'
              '说明见 docs/knowledge/qiming/起名-五格合编.md。三书都是现代著作、有版权：本表只录笔画、格数、五行、等级等事实；'
              '「要点」都是整理者自拟关键词，不是书中判语。页码均为 PDF 页。三才只给五行组合，不判吉凶（待创始人定，第八批结论 D6）。'),
        stroke_rule=dict(
            basis='繁体（康熙字典）笔画，不用简体；异体不算繁体（B092 p044；B093 p145；B094 p048–p049）。简体先换繁体，一简多繁由用户按字义选。',
            pianpang=[dict(偏旁=a, 本字=b, 画=n, B092=c, B093=d, B094=e, 说明=f) for a, b, n, c, d, e, f in PIANPANG],
            scope=dict(默认='全部还原：表中偏旁不论是否该字康熙部首，都按本字计（三书文字均不限部首；B092 汇 14＝匯 13＋氵1 为旁证）',
                       备选='只在作该字康熙部首时还原（B095 p056–p057 一家之说，酒 10、巡 6）',
                       实现='康熙字典总笔画本已按部首本字计；默认口径另需非部首位置偏旁的拆字数据', 待定='第八批结论 D8'),
            aicao=dict(统一='从「艸」的艹一律 6 画（三书都有 6 画例）',
                       各书='B092 p044、B094 p053–p054 明文分 3／4／6／8 四种（敬 12、黄 12、芳花蕾、荣 14 莹 15）；B093 p145 一律 6',
                       合编取舍='3／4／8 的例字繁体本不从艸（黃、榮、瑩、敬），直接按康熙繁体总笔画计（黃 12、榮 14、瑩 15 与书同；敬康熙 13，书作 12）'),
            yue=dict(统一='肉月 6（B093、B094）；日月之月 4（B093）', 实现='康熙部首为肉者 6；非部首位置的月是否属肉，书无判别规则，默认按 4，需逐字表时再定'),
            number_chars=dict(规则='一至十按数值计画（B093 p145、B094 p053–p054；B092 未见）；百以上按实际繁体笔画（B093；B094 举百 6、千 3、萬 15）',
                              表=NUM_CHARS),
            excluded=['B093 p145「片(半)5」所指不明，不用'],
        ),
        formulas=dict(
            符号='S1、S2＝姓第一、二字笔画；G1、G2、G3＝名第一、二、三字笔画；「补 1」只加在天格（单姓）、地格（单名），总格不加',
            组合=[
                dict(组合='单姓单名', 天='S1+1', 人='S1+G1', 地='G1+1', 外='2', 总='S1+G1', 出处='B092 p043–p045；B093 p145；B094 p053', 一致=True),
                dict(组合='单姓双名', 天='S1+1', 人='S1+G1', 地='G1+G2', 外='G2+1', 总='S1+G1+G2', 出处='同上', 一致=True),
                dict(组合='复姓单名', 天='S1+S2', 人='S2+G1', 地='G1+1', 外='S1+1', 总='S1+S2+G1', 出处='B092 p044、B094 p053 通式「总−人＋补的数」（两书无例）',
                     一致=False, 备选=dict(外='S1+G1', 出处='B093 p183 司马光例（p145 未列）')),
                dict(组合='复姓双名', 天='S1+S2', 人='S2+G1', 地='G1+G2', 外='S1+G2', 总='S1+S2+G1+G2', 出处='B092 p045 东方文辉；B093 p146 司马相如；B094 p053 东方文德', 一致=True),
                dict(组合='父母双姓连用＋双名', 说明='两姓当复姓算，同复姓双名', 出处='B094 p019 穆陈睿颉', 一致=True),
                dict(组合='单姓三字名（四字名）', 天='S1+G1', 人='G1+G2', 地='G2+G3', 外='S1+G3', 总='S1+G1+G2+G3', 出处='B092 p074 熊恩宇泽（前两字当复姓、后两字当双名，由格数反推）',
                     一致=False, 备选=dict(天='S1+1', 人='S1+G1', 地='G2+G3', 外='总−人+1（书未列，整理者按通式推）', 出处='B094 p016 程清晨原')),
            ],
            外格通式='外＝总−人＋补的 1 的个数（单姓、单名各补 1）',
            不支持='复姓三字名（五字）三书都没有',
        ),
        over81=dict(规则='n≤81 照查；n>81 取 ((n−1) mod 80)+1', 出处='B092 p046 除 80 取余（161→1，余 0 书未说，按 80）；B093 p171–p172 减 80 再查（161 得 81）；两说只在 161、241… 差 1 与 81，B092 两数同为吉。B094 未见',
                    注='B093 另列 82 画要点，与其自己「82 同 2」矛盾，不用'),
        wuxing_by_last_digit=dict(规则='格数个位 1、2 木；3、4 火；5、6 土；7、8 金；9、0 水', 表={k: WX[k] for k in '1234567890'}, 出处='B092 p043；B093 p146、p187；B094 全书例题'),
        yinyang=dict(规则='格数奇为阳、偶为阴（个位 0 作 10，属阴）', 出处='B092 p040；B093 p137（天数奇、地数偶）；B094 未用于判名',
                     注='B092 p039 说阴阳和合为吉、全阴全阳为凶，书无量化门槛，只展示'),
        shu81=dict(等级来源='B092（创始人 2026-12-07 定）', 标记=b92['marks'], 计数=dict(cnt), 表=shu81,
                   注='B092 要点、B093 要点都是整理者自拟关键词；B093 不分等级，倾向是整理者归纳，只作补充说明，不改等级。B092 p045 称凶数的五行若为八字所喜可反凶为吉（只能提示）'),
        sancai125=dict(说明='三才＝天、人、地三格的五行。合编默认只展示组合与生克关系，不判吉凶（待创始人定，第八批结论 D6）。B093 成功运（天配人）、基础运（人配地）原等级只作参考字段',
                       表=sancai),
        huiyan=dict(
            说明='例名逐字笔画照书（不是统一口径笔画）；按统一算法重算，与书中所印格数、格旁五行比对',
            计数=dict(by_book), 吻合=sum(r['结果'] == '吻合' for r in recs), 不合=sum(r['结果'] == '不合' for r in recs),
            无书印格数=sum(not r['书中格数'] and not r['书中五行'] for r in recs),
            不合项=[dict(书=b, 姓名=n, 项=k, 类别=KNOWN[(b, n, k)][0], 说明=KNOWN[(b, n, k)][1]) for b, n, k in KNOWN],
            同字异值={ch: [f'{n}（{b}）' for n, b in v] for ch, v in sorted(diff.items())},
            例=recs),
    )
    p = DATA / 'qiming-wuge.json'
    p.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    print(f'81 数：1–81 齐全，B092 吉 {cnt["吉"]}、半吉 {cnt["半吉"]}、凶 {cnt["凶"]}')
    print(f'三才：{len(sancai)} 组齐全')
    h = out['huiyan']
    print(f'回验：{len(recs)} 例（{dict(by_book)}），吻合 {h["吻合"]}（其中 {h["无书印格数"]} 例书不单列格数，只验人地总为吉数），'
          f'不合 {h["不合"]} 例 {len(KNOWN)} 项，全在白名单')
    for (b, n, k), (cat, why) in KNOWN.items():
        print(f'  {b} {n} {k}：{cat}｜{why}')
    print('B092 第八章 81 数标注与表不一：', '；'.join(KNOWN_LEVEL.values()))
    print('同字异值：', '；'.join(f'{ch} ' + '／'.join(f'{n}{b}' for n, b in v) for ch, v in sorted(diff.items())) or '无')
    print('写出', p.relative_to(ROOT))


if __name__ == '__main__':
    main()
