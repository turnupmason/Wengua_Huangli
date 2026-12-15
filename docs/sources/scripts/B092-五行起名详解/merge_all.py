"""B092《五行起名详解》合并表：把分在多份 JSON 的同类表各合成一份完整表（原分段 JSON 保留不动）。

用法：python -X utf8 -I merge_all.py [仓库根]
须在 build_p001_p040.py、build_p041_p080.py 之后运行（读它们写出的 JSON）。
输出：
  docs/sources/data/B092-wuge-lizi.json  全书五格例名合表（第三章例解 3、第四章范例 1、第五章候选 42 与同笔画名 48、第八章名作 4；歌星 22 条声称另列）
  docs/sources/data/B092-zi-all.json     全书用字合表（每字汇集：偏旁五行、书给笔画、日元弱用字组、实例补五行、性别、字形类、结构、生僻）
p042–p043、p055–p058 的例字表此前未入 JSON，本脚本按分段稿 02 的表照录为字面量（只录字，不录释义）。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
"""
import json, pathlib, sys
from collections import defaultdict

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
load = lambda n: json.loads((DATA / n).read_text(encoding='utf-8'))
SHU = {e['n']: e for e in load('B092-81shu.json')['shu']}
SHILI = load('B092-shili.json')
MZ = load('B092-p121-p160-mingzhu-wuge.json')
ZW = load('B092-zi-wuxing.json')
WX = '木木火火土土金金水水'
SOURCE = {'title': '五行起名详解', 'authors': '毛上文、温芳 编著', 'publisher': '气象出版社（数字图书馆信息页：2011.01）', 'ledger': 'B092',
          'copyright': '现代著作，有版权；只录字、笔画、格数、五行、吉凶标记等事实属性，不录释义、判语原文'}
assert sorted(SHU) == list(range(1, 82)), '81 数不全'


def wx(n):
    return WX[(n - 1) % 10] if n % 10 else '水'


def shu(n):  # 书 p046：81 以上除盈数 80 取余；余 0 书未说，按 80 处理
    return n if n <= 81 else (n % 80 or 80)


def wuge(S, G):
    tian = sum(S) if len(S) == 2 else S[0] + 1
    ren, di, zong = S[-1] + G[0], (sum(G) if len(G) == 2 else G[0] + 1), sum(S) + sum(G)
    wai = zong - ren + (len(S) == 1) + (len(G) == 1)
    return {'tian': tian, 'ren': ren, 'di': di, 'zong': zong, 'wai': wai}


def split(name, strokes):  # 四字名按前二后二；三字、二字名单姓
    k = 2 if len(name) == 4 else 1
    pairs = list(zip(name, strokes))
    return pairs[:k], pairs[k:]


rows = []


def add(kind, name, page, S, G, book=None, label=None, extra=None):
    c = wuge([s for _, s in S], [g for _, g in G])
    r = {'kind': kind, 'name': name, 'page': page, 'surname': S, 'given': G, 'computed': c,
         'wuxing': {k: wx(v) for k, v in c.items()}, 'mark81': {k: SHU[shu(v)]['mark'] for k, v in c.items()}}
    if book:
        r['book'] = book
        bad = {k: (v, c[k]) for k, v in book.items() if v != c[k]}
        assert not bad, f'{name} 书中格数与公式不合 {bad}'
    if label:
        r['label'] = label
    r.update(extra or {})
    rows.append(r)


for e in SHILI['wuge_lijie']:
    add('第三、四章例解', e['id'], e['page'], e['surname'], e['given'], e['book'], e['label'])
for e in SHILI['shili']:
    for c in e['candidates']:
        add('第五章候选', c['name'], e['pages'], c['surname'], c['given'], c['book'], c['label'], {'case': e['no']})
    for a in e['alternates']:
        S, G = split(a['name'], a['pattern'])
        add('第五章同笔画名', a['name'], e['pages'], [list(x) for x in S], [list(x) for x in G], extra={'case': e['no']})
for e in MZ['examples']:
    add('第八章名作', e['name'], e['page'], e['surname'], e['given'], e['book'], e['label'])
add('第八章名作', '贾宝玉', 'p118', [['贾', 13]], [['宝', 20], ['玉', 5]], {'tian': 14, 'ren': 33, 'di': 25, 'zong': 38}, {'tian': '凶', 'ren': '吉', 'di': '吉', 'zong': '半吉'})

# 书中格旁五行标注与尾数五行不合处：只应是已登记的两处
lab_bad = []
for r in rows:
    for k, v in (r.get('label') or {}).items():
        w = next((ch for ch in v if ch in '金木水火土'), None)
        if w and w != r['wuxing'][k]:
            lab_bad.append(f"{r['name']} {k} 书标{v} 应{r['wuxing'][k]}")
assert sorted(lab_bad) == sorted(['程善慈 ren 书标土吉 应火', '关烨新 ren 书标木吉 应土']), lab_bad
# 书中格旁写「吉」的格，都是 81 数 ○ 数（第三、四、五章口径）
for r in rows:
    if r['kind'] in ('第三、四章例解', '第五章候选'):
        for k, v in (r.get('label') or {}).items():
            assert ('吉' in v) == (r['mark81'][k] == '○'), (r['name'], k, v)
# 第五章候选与同笔画名：人格、地格、总格全为 ○ 数（作者实际门槛，书未明文）
ch5 = [r for r in rows if r['kind'].startswith('第五章')]
assert all(r['mark81'][k] == '○' for r in ch5 for k in ('ren', 'di', 'zong')), '第五章有非 ○ 的人地总格'
counts = defaultdict(int)
for r in rows:
    counts[r['kind']] += 1
assert dict(counts) == {'第三、四章例解': 3, '第五章候选': 42, '第五章同笔画名': 48, '第八章名作': 4}, dict(counts)
for r in rows:
    for ch, s in r['surname'] + r['given']:
        assert len(ch) == 1 and isinstance(s, int) and s > 0, (r['name'], ch, s)

(DATA / 'B092-wuge-lizi.json').write_text(json.dumps({
    'source': SOURCE, 'pages': 'PDF p045、p064–p079、p118、p122、p127、p129',
    'stroke_basis': SHILI['stroke_basis'],
    'formula': SHILI['wuge_rules'] | {'over81': '除盈数 80 取余（p046 书例 161→1）；余 0 书未说，本表按 80'},
    'note': '全部书中格数按公式重算吻合；格旁五行标注只有 label_errors 两处与尾数五行不合；第五章 90 个名字人格、地格、总格全为 81 数 ○ 数。歌星例只有某一格的声称，另列 geshou_claims（6 条与书自己的公式不合）。',
    'counts': dict(counts), 'label_errors': lab_bad, 'examples': rows, 'geshou_claims': SHILI['geshou'],
}, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')

# ---------- 用字合表 ----------
Z = defaultdict(lambda: defaultdict(list))
for e in ZW['zi']:
    Z[e['zi']]['wuxing_book'].append({'wuxing': e['wuxing'], 'yinyang': e.get('yinyang'), 'basis': e['basis'], 'page': e['page']})
for r in rows:
    for ch, s in r['surname'] + r['given']:
        Z[ch]['bihua_book'].append({'bihua': s, 'from': r['name'], 'page': r['page']})
seen = set()
for g in SHILI['geshou']:  # 歌星例「郭15 富12」式笔画；「格10（由总格反推）」不是书给的，不收；同人两条去重
    for tok in g['strokes_in_book'].split():
        ch, s = tok[0], tok[1:]
        if s.isdigit() and (ch, s, g['name']) not in seen:
            seen.add((ch, s, g['name']))
            Z[ch]['bihua_book'].append({'bihua': int(s), 'from': g['name'], 'page': 'p045–p046'})
for e in SHILI['shili']:
    for w, chars in e['bu_zi'].items():
        for ch in chars:
            Z[ch]['bu_wuxing_shili'].append({'wuxing': w, 'case': e['no'], 'page': e['pages']})
# p042–p043：日元某行弱时取「同类或生我」之字（书只列组，不逐字定五行）
RIYUAN_RUO = {
    '金': ('金或土', 'p042', '钢 铁 锋 剑 秋 百 西 钊 钟 钱 锐 铄 天'),
    '木': ('木或水', 'p043', '春 东 仁 青 秀 森 林 材 茵 萃 芬 卉 花 芹 桂 根 芉 艺 芝 芸 苇 芦 芭 荣 莎 莉 叶 葆 蓓 蓉 杉 杰 栋 椿 榕 标 权 海 河 江'),
    '水': ('水或金', 'p043', '江 海 清 河 泽 水 雨 霜 云 露 润 浩 涛 治 雪 汗 池 汪 沛 淋 沫 波 洁 洞 涓 淑 渝 淳 澳'),
    '火': ('火或木', 'p043', '红 炎 煌 日 炳 灿 光 炜 煜 炫 暖'),
    '土': ('土或火', 'p043', '坡 坚 峰 坤 方 玉 田 坦 袁 圻 坪 垠 幸 城 增 境 培 基 坤 磊'),  # 坤 书中重出
}
for ruo, (qu, pg, s) in RIYUAN_RUO.items():
    for ch in dict.fromkeys(s.split()):
        Z[ch]['riyuan_ruo_yongzi'].append({'riyuan_ruo': ruo, 'qu': qu, 'page': pg})
LISTS = {  # p055–p058，字表照录
    'zixing_xing': ({'强型': '炎 成 威 飞 龙 战 义 豪', '实型': '图 国 阁 凤 基 树 卫 泰', '弱型': '斗 平 年 市 幸 帛 科 隼', '虚型': '几 口 门 穴 人 方 行 弓'}, 'p055–p056'),
    'zixing_lei': ({'肥': '施 圆 农 健 丰 满 赐 协 朝 态 备', '瘦': '匕 小 干 表 卜 子 于 千 卞', '长': '早 芥 申 奇 年 平 芽 衣 辛 竹',
                    '短': '四 丑 士 正 世 企 田 土 丘 生 女', '强': '奋 成 泰 威 光 飞 武 猛', '弱': '念 意 美 梦 媛 苗 花 姿',
                    '虚': '幽 亢 己 门 口 空', '实': '国 福 昌 室 宜 凰 凤 尊'}, 'p056'),
    'jiegou': ({'独体': '丁 乙 民', '上下': '英 青 圣 霖 翠 智', '左右': '琪 崎 振', '左中右': '树 班', '半包围': '包 进 匡',
                '全包围': '国 团 园', '交叉': '申 来 农', '品字形': '晶 鑫 森'}, 'p056–p057'),
    'xingbie': ({'男': '毅 杰 博 豪 宗 宏 坚 世 举 恒 力 决 定 意 栋 楷 冠', '女': '婷 瑶 彤 凤 蓉 涵 丹 洁 慧 芳 婵 娟 颖 美', '中性': '君 瑜 春'}, 'p057–p058'),
    'shengpi': ({'未收《通用规范汉字表》（意见稿）': '皝 儁'}, 'p058'),
}
for field, (groups, pg) in LISTS.items():
    for k, s in groups.items():
        for ch in dict.fromkeys(s.split()):
            Z[ch][field].append({'value': k, 'page': pg})

zi = []
for ch in sorted(Z):
    rec = {'zi': ch, **{k: v for k, v in Z[ch].items()}}
    vals = sorted({b['bihua'] for b in rec.get('bihua_book', [])})
    if vals:
        rec['bihua_values'] = vals
    zi.append(rec)
conflict = {r['zi']: r['bihua_values'] for r in zi if len(r.get('bihua_values', [])) > 1}
assert conflict == {'杰': [8, 12]}, f'书给笔画同字异值：{conflict}'
for r in zi:
    for k in ('wuxing_book', 'bu_wuxing_shili'):
        assert all(set(x['wuxing'].split('+')) <= set('金木水火土') for x in r.get(k, [])), r
    assert all(isinstance(b['bihua'], int) and b['bihua'] > 0 for b in r.get('bihua_book', [])), r
# 实例「字形字意补 X」与偏旁五行表都录到的字，两处五行应一致
both = [(r['zi'], r['wuxing_book'][0]['wuxing'], r['bu_wuxing_shili'][0]['wuxing']) for r in zi if 'wuxing_book' in r and 'bu_wuxing_shili' in r]
assert all(a == b for _, a, b in both), both
nb = sum('bihua_book' in r for r in zi)
(DATA / 'B092-zi-all.json').write_text(json.dumps({
    'source': SOURCE, 'pages': 'PDF p020–p023、p042–p043、p045–p079、p118–p129',
    'stroke_basis': '书给笔画（bihua_book）照书录，口径为书中自定的繁体＋偏旁还原，十余字不合口径（见 B092-wuge-lizi.json stroke_basis）；偏旁五行表字例的笔画为整理者按简体计，本表不收。',
    'fields': {'wuxing_book': '书中字五行例：偏旁定五行 140 字＋三点水例＋声韵例（p020–p023；凯为木＋土两行并记）', 'bihua_book': '书中例名所给笔画', 'riyuan_ruo_yongzi': 'p042–p043 日元某行弱时的用字组（书只给组，取同类或生我之行，不逐字定五行）',
               'bu_wuxing_shili': '第五章实例「字形字意补 X」', 'zixing_xing': '强弱虚实四型', 'zixing_lei': '肥瘦长短强弱虚实八类', 'jiegou': '字结构八种',
               'xingbie': '男女用字、中性字', 'shengpi': '生僻字例'},
    'note': f'共 {len(zi)} 字；有书给笔画者 {nb} 字；同字异画只有「杰」（歌星例 8＝杰，例十四 12＝傑）。偏旁表与实例补五行都录到的字 {len(both)} 个，五行一致。',
    'zi': zi,
}, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
print(f'五格例名 {len(rows)} 个 {dict(counts)}；格旁五行标注不合 {len(lab_bad)} 处（已登记）；歌星声称 {len(SHILI["geshou"])} 条')
print(f'用字合表 {len(zi)} 字，书给笔画 {nb} 字，同字异画 {conflict}，偏旁表与实例补五行重叠 {len(both)} 字一致；全部断言通过')
