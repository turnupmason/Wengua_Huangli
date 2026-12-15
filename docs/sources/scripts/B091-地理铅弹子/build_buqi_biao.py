"""B091 补录表（2026-12-14 补齐 S4）：分段稿里已逐格看图录成 Markdown、但还没有机读版的表，统一转成
docs/sources/data/B091-buqi-biao.json（人读版 .txt 由 gen_txt.py 生成）。

用法：python -X utf8 -P -E build_buqi_biao.py [仓库根]
- 来源：docs/knowledge/fengshui/B091/0*.md 的表（2026-12-07 分段稿逐页看图录入；2026-12-14 抽对原图：
  九星入九宫书页 214–217、二十四水歌书页 31–37、吊宫注字书页 333–341 各表与图一致）。
- 另加「二十四向食旺煞数」（书页 136 正文，原书是一句话列数，这里拆成表）。
- 自检：各表行数、九星入九宫 9 星 × 9 宫（文曲入九宫、右弼入一宫原书缺，记 2 格缺文）、二十四向数目合计。
AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[4]
KD = ROOT / 'docs/knowledge/fengshui/B091'
OUT = ROOT / 'docs/sources/data/B091-buqi-biao.json'

# (分段稿, 表头首格, 表在该节内第几张(0 起), 机读名, 书页, 行数)
WANT = [
    ('01', '水', 0, '二十四水合局破局_八首歌诀', '31–64', 23),
    ('02', '局名', 0, '天地定位四局', '78–80', 4),
    ('02', '类别', 0, '左右旋四十八局例图', '104–113', 6),
    ('02', '#', 0, '杨筠松左右旋龙诗', '106–117', 32),
    ('02', '星', 0, '九星砂形', '137–141', 8),
    ('02', '情形', 0, '先后内外应期', '145–152', 8),
    ('02', '砂形', 0, '龙砂相配看砂断', '152–155', 7),
    ('03', '廖名', 0, '广拨砂歌杨廖对名', '166–167', 9),
    ('03', '宫', None, '九星入九宫', '214–230', 83),  # 81 格＋文曲、廉贞、破军三条「总」评，减右弼缺表的一格见下
    ('04', '方与位关系', 0, '要诀粗讲方位生克', '271–273', 6),
    ('04', '地', 0, '八卦飞爻三地应验', '279–281', 3),
    ('05', '砂／星', 0, '任塘西山砂位应年', '315–316', 12),
    ('05', '例', 0, '吊宫法书例', '331–332', 6),
    ('05', '注字', 0, '吊宫图注字含义', '333–389', 18),
]
STARS = ['贪狼', '巨门', '禄存', '文曲', '廉贞', '武曲', '破军', '左辅', '右弼']


def tables(text):
    """返回 [(表头, 行列表, 表前最近的粗体星名)]。"""
    L = text.split('\n')
    out, i = [], 0
    while i < len(L):
        if re.match(r'\s*\|[-| :]+\|\s*$', L[i]) and i > 0 and L[i - 1].strip().startswith('|'):
            head = [c.strip() for c in L[i - 1].strip().strip('|').split('|')]
            rows, j = [], i + 1
            while j < len(L) and L[j].strip().startswith('|'):
                rows.append([c.strip() for c in L[j].strip().strip('|').split('|')])
                j += 1
            star = next((m.group(1) for k in range(i - 2, max(i - 6, 0), -1) for m in [re.match(r'\*\*(\S{2})\*\*', L[k].strip())] if m), None)
            out.append((head, rows, star))
            i = j
        else:
            i += 1
    return out


def main():
    seg = {f.name[:2]: f.read_text(encoding='utf-8') for f in sorted(KD.glob('0*.md'))}
    res = {}
    for sg, first, nth, name, pages, nrow in WANT:
        ts = [t for t in tables(seg[sg]) if t[0][0] == first]
        if nth is None:  # 九星入九宫：九张「宫｜逐山断」表，按表前星名
            rows = []
            for head, rs, star in ts:
                assert star in STARS, star
                rows += [{'星': star, '宫': r[0], '逐山断': r[1]} for r in rs]
            res[name] = {'书页': pages, '来源': f'分段稿 {sg}', '表头': ['星', '宫', '逐山断'], '行': rows}
        else:
            head, rs, _ = ts[nth]
            res[name] = {'书页': pages, '来源': f'分段稿 {sg}', '表头': head, '行': [dict(zip(head, r)) for r in rs]}
        got = len(res[name]['行'])
        assert got == nrow, (name, got, nrow)
    # 九星入九宫：每星 9 宫齐（文曲入九宫、右弼入一宫原书有题无文／「遗一宫」，分段稿记为缺文）
    nine = res['九星入九宫']['行']
    per = {s: [r['宫'] for r in nine if r['星'] == s and r['宫'] != '总'] for s in STARS}
    res['九星入九宫']['各星宫数'] = {s: len(v) for s, v in per.items()}
    assert all(len(set(v)) == len(v) for v in per.values()), per
    # 廉贞本位在中宫（星题已述，书中不另列「入中宫」）；文曲入九宫、右弼入一宫有题无文，仍各占一格
    assert sum(len(v) for v in per.values()) == 80 and '中宫' not in per['廉贞'] and all(len(v) == 9 for s, v in per.items() if s != '廉贞'), per
    res['九星入九宫']['缺文'] = [f"{r['星']}·{r['宫']}" for r in nine if re.search(r'无文', r['逐山断'])]
    # 二十四向食旺煞数（书页 136）
    sw = {
        '乙丁辛癸': {'旺': 4, '泄': 4, '奴': 4, '煞': 4, '食': 12},
        '子午卯酉甲庚丙壬': {'食': 4, '奴': 4, '泄': 4, '煞': 4, '旺': 12},
        '辰戌丑未': {'食': 4, '旺': 4, '泄': 4, '奴': 4, '煞': 12},
    }
    for k, v in sw.items():
        assert sum(v.values()) == 28, k  # 原书三组各计 28 个位（4×4＋12），不等于 24 山，照原书
    res['二十四向食旺煞数'] = {'书页': '136', '来源': '书页 136 正文（p069 右）', '说明': '以分金坐穴五行为我，挨星尖上轮二十四位，各向所得食神、旺神、奴、泄、煞的位数；原书三组各计 28 位（多于 24 山），寅申巳亥、乾坤艮巽两组未述', '表': sw}
    data = {
        'source': {'书名': '地理正义铅弹子砂水要诀', '著者': '严陵张九仪', '版本': '正海出版社 1994 影印本（大山书店总经销）', '台账': 'B091'},
        'pages': '书页 31–389 各篇中原已录成 Markdown 的表（补成机读版）',
        'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。各表内容取自分段稿（逐页看图录入），本次只转机读、不改字；要点栏为整理者概括。生成：docs/sources/scripts/B091-地理铅弹子/build_buqi_biao.py',
        **res,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('ok', {k: len(v['行']) if '行' in v else len(v['表']) for k, v in res.items()}, '缺文', res['九星入九宫']['缺文'])


if __name__ == '__main__':
    main()
