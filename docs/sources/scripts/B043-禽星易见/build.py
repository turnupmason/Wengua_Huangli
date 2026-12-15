# B043《禽星易见》构建：
#   1. zhishi.py 手写条目 ＋ B043-qinxing.json 自动条目 → docs/knowledge/qinxing/B043-演禽术逐条.md（含 281 段逐段去向表）
#   2. 掌图机读 docs/sources/data/B043-zhangtu.json（据 duikan.json figures，刻本 PDF 44）
#   3. 各份机读数据的同名 .txt 人读版（qinxing、shensha、shiqin、duikan、zhangtu；yiwu.txt 由 yiwu.py 写）
# 运行（仓库根目录）：python3 -X utf8 -P -E "docs/sources/scripts/B043-禽星易见/build.py"   需要 docx（_paths.DOCX）切段
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -P 不加脚本目录
from _paths import ROOT, DATA, segs
from zhishi import K

X = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
YAO7 = '日月火水木金土'
KBOUT = ROOT / 'docs/knowledge/qinxing/B043-演禽术逐条.md'

# 段落分节（docx 段号，含首尾）。每节至少要有一条知识点；check.py 也核这张表。
SECTIONS = [
    (1, 2, '书名、著者、演禽赋题'), (3, 3, '演禽赋全文及夹注'), (4, 6, '二十八宿名'), (7, 11, '高禽'),
    (12, 13, '禽星吞啖'), (14, 15, '七元将头'), (16, 18, '七元二十八将、四将管日'), (19, 102, '七元时禽总括与起例表'),
    (103, 105, '年上起月（年禽、月禽）'), (106, 107, '日上起时、番禽到将'), (108, 109, '禽星喜忌宫'), (110, 111, '演禽锁泊'),
    (112, 135, '禽星得地变化、变化诗'), (136, 189, '二十八禽逐禽详解'), (190, 198, '禽八门'), (199, 212, '凶煞与贵人'),
    (213, 220, '子房、孔仪、孔明诸诀'), (221, 237, '禽星四不知'), (238, 239, '天目地耳'), (240, 246, '横天伏断、天影日、十恶大败日'),
    (247, 248, '禽断秘诀'), (249, 250, '演用禽星条目总则'), (251, 280, '十五占'),
]


# 纯标题段（docx 段号）；其余无条目的短段都是上段接续（如 116「诸禽入此不化」）
TITLES = {1, 4, 7, 12, 14, 16, 19, 108, 110, 112, 134, 190, 197, 199, 201, 203, 205, 207, 209, 211, 213, 215, 217, 219, 240, 242, 247, 249} | set(range(251, 280, 2))


def sec_of(n):
    return next(i for i, (a, b, _) in enumerate(SECTIONS) if a <= n <= b)


def qin_segs(S, qx):
    """逐禽详解：每禽起段（「×禽在天」）到下一禽起段之前。docx 翼作翌。"""
    start = {}
    for r in qx['xiu28']:
        key = '翌' if r['xiu'] == '翼' else r['xiu']  # 亢作「亢金在天」，余作「×禽在天」
        start[r['xiu']] = next(i for i in range(136, 190) if S[i].startswith(key) and '在天' in S[i][:4])
    order = sorted(start.items(), key=lambda kv: kv[1])
    span = {}
    for j, (x, a) in enumerate(order):
        b = order[j + 1][1] - 1 if j + 1 < len(order) else 189
        span[x] = (a, b)
    return span


def auto_entries(qx, span):
    out = []
    for r in qx['xiu28']:
        a, _ = span[r['xiu']]
        bo = '；'.join(f'泊{k}「{v}」' if len(k) == 1 else f'{k}{v}' for k, v in r['bo'].items())
        parts = [f"{r['name']}（{r['yao']}曜，{r['qin']}）：在天号{r['tian_name']}，{r['star_count']}星，宫次{r['zodiac']}，分野{r['fenye']}",
                 f"{r['jiangxing']}为将星，宜用{r['yongshi']}", f"元辰宫{r['yuanchen_gong']}",
                 r['he'] and f"合{r['he']}", r['shi_tun'] and f"食／吞{r['shi_tun']}", r['wei'] and f"畏{r['wei']}",
                 r['huagai'] and f"华盖{r['huagai']}", r['jiangxing_pos'] and f"将星位{r['jiangxing_pos']}", r['wangshuai'], f'泊宫：{bo}']
        out.append((a, '逐禽', '；'.join(p for p in parts if p) + '。'))
    for b in qx['fu_bo_seg3']:
        out.append((3, '课名', f"{b['xiu']}泊{b['gong']}：{b['ke']}"))
    for t in qx['tun_dan_seg13']:
        out.append((13, '吞啖', t))
    return out


def seg_table(S, entries, span):
    """281 段逐段去向。"""
    has = {}
    for n, k, _ in entries:
        if isinstance(n, int):
            has.setdefault(n, []).append(k)
    owner = {n: x for x, (a, b) in span.items() for n in range(a, b + 1)}
    rows = []
    for n, t in enumerate(S):
        if n == 0:
            rows.append((n, 0, '空段', '—')); continue
        a, b, title = SECTIONS[sec_of(n)]
        if n in has:
            ks = has[n]; kind = '已录'; where = '、'.join(f'{k}×{ks.count(k)}' for k in dict.fromkeys(ks))
        elif 19 <= n <= 102:
            kind = '已录（表）'; where = 'B043-shiqin.json（时禽表 588 格及小注）；歌诀、表头见本节条目'
        elif n in owner:
            kind = '已录（续段）'; where = f'逐禽「{owner[n]}」条'
        elif 222 <= n <= 237:
            kind = '已录（表）'; where = '段 221「禽星四不知」表条；shensha.json si_buzhi'
        elif n in TITLES:
            kind = '标题'; where = f'标题「{t}」（{title}）'
        else:
            prev = max(m for m in has if m < n)
            assert sec_of(prev) == sec_of(n), n
            kind = '已录（续段）'; where = f'段 {prev} 条（上段接续）'
        rows.append((n, len(t), kind, where))
    return rows


def write_kb(S, qx):
    span = qin_segs(S, qx)
    entries = list(K) + auto_entries(qx, span)
    rows = seg_table(S, entries, span)
    by = {}
    for n, k, c in entries:
        key = -2 if n == 'T' else (19 if n == 'F' else n)
        by.setdefault(sec_of(key) if key >= 0 else -1, []).append((key, k, c, '掌图' if n == 'F' else f'段{n}'))
    L = ['# B043《禽星易见》· 演禽术逐条知识点', '',
         '> 来源：创始人交付 `禽星易见.docx`（281 段），与文渊阁四库写本影印（NTUT-9910016158，110 页）逐页对勘（[B043-duikan.json](../../sources/data/B043-duikan.json)）。',
         '> 整理：Claude（AI），2026-12-14。**AI 录入整理；创始人 2026-12-06 授权默认审定。** 本文件由 `docs/sources/scripts/B043-禽星易见/build.py` 生成（手写条目在同目录 `zhishi.py`），不要手改。',
         '> 条目是整理者概括，原文只引短句；异文、疑误按 [B043-yiwu.json](../../sources/data/B043-yiwu.json) 的结论取字（如「𭥦」作昴、「胄」作胃、刻本「衰」「乾」等）。',
         '> 总述与推法说明见 [B043-禽星易见.md](B043-禽星易见.md)；黄历候选见 [B043-buqi.md](../../rules/candidates/B043-buqi.md)。', '']
    from collections import Counter
    c = Counter(k for _, k, _ in entries)
    L += [f'条目共 {len(entries)} 条：' + '、'.join(f'{k} {v}' for k, v in c.most_common()) + '。', '']
    L += ['## 〇、著录（四库提要、衔名，刻本 PDF 4–7、109；docx 无）', '']
    L += [f'- 〔{k}〕{t}' for _, k, t, _ in by.get(-1, [])] + ['']
    for i, (a, b, title) in enumerate(SECTIONS):
        L += [f'## {i + 1}、{title}（段 {a}–{b}）' if a != b else f'## {i + 1}、{title}（段 {a}）', '']
        items = sorted(by.get(i, []), key=lambda e: (e[0], 0 if e[1] not in ('逐禽', '课名', '吞啖') else 1))
        assert items, title
        for _, k, t, where in items:
            L.append(f'- 〔{k}·{where}〕{t}')
        L.append('')
    L += ['## 附：281 段覆盖去向（S2）', '', '| 段 | 字数 | 状态 | 去向 |', '|---|---|---|---|']
    L += [f'| {n} | {w} | {k} | {d} |' for n, w, k, d in rows]
    from collections import Counter as C2
    cnt = C2(r[2] for r in rows)
    L += ['', f"合计 {len(rows)} 段：" + '、'.join(f'{k} {v}' for k, v in cnt.items()) + '；漏段 0。']
    KBOUT.write_text('\n'.join(L) + '\n', encoding='utf8')
    return entries, rows


def write_zhangtu(dk):
    fig = next(f for f in dk['figures'] if f['pdf'] == 44)
    finger = {'寅': '食指根节', '卯': '食指中节', '辰': '食指上节', '巳': '食指指尖', '午': '中指指尖', '未': '无名指指尖', '申': '小指指尖',
              '酉': '小指上节', '戌': '小指中节', '亥': '小指根节', '子': '无名指根节', '丑': '中指根节'}
    jiang = {'子': '甲子', '卯': '己卯', '午': '甲午', '酉': '己酉'}
    yuanri = {'寅': (1, '虚'), '卯': (2, '鬼'), '辰': (3, '箕'), '巳': (4, '毕'), '午': (5, '氐'), '未': (6, '奎'), '申': (7, '翼')}
    z = {'meta': {'ledger': 'B043', 'what': '七元时禽掌图（刻本 PDF 43 标题、PDF 44 图；docx 无）', 'by': 'Claude（AI），2026-12-14，据 B043-duikan.json figures 与 PDF 44 放大复看',
                  'review': 'AI 录入整理；创始人 2026-12-06 授权默认审定',
                  'note': '左手掌诀，拇指无字。四正位标四将起日；寅至申七位标各元「日」（太阳直日）子时起宿。午位宿字模糊，据五元时禽表定作氐（yiwu Q35）。'},
         'positions': {zh: {'finger': finger[zh], **({'jiang': jiang[zh]} if zh in jiang else {}),
                            **({'yuan': yuanri[zh][0], 'ri_zishi_xiu': yuanri[zh][1]} if zh in yuanri else {})} for zh in ZHI},
         'labels': fig['labels']}
    json.dump(z, open(DATA / 'B043-zhangtu.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    return z


# ---------------------------------------------------------------- .txt 人读版
def flat(o, pre=''):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from flat(v, f'{pre}{k}.' if not isinstance(v, (str, int, float, type(None))) else f'{pre}{k}')
    elif isinstance(o, list) and all(isinstance(x, (str, int)) for x in o):
        yield pre.rstrip('.'), '、'.join(map(str, o))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from flat(v, f'{pre}{i}.')
    else:
        yield pre.rstrip('.'), '' if o is None else str(o)


def txt_generic(name, d, title):
    L = [title, 'AI 录入整理；创始人 2026-12-06 授权默认审定。机读见同名 .json；本文件由 build.py 生成。', '']
    for k, v in flat(d):
        L.append(f'{k}：{v}')
    (DATA / name).write_text('\n'.join(L) + '\n', encoding='utf8')


def txt_shiqin(d):
    L = ['B043《禽星易见》七元时禽起例表（段 19–102；刻本 PDF 28–41）', 'AI 录入整理；创始人 2026-12-06 授权默认审定。机读见 B043-shiqin.json；本文件由 build.py 生成。',
         '每格「宿〔小注〕」；行＝时支，列＝日禽七曜。', '', '规则：' + d['rule'], '']
    for y in '1234567':
        L += [f'【{"一二三四五六七"[int(y) - 1]}元】歌：{d["verse"][y]}', '时 ｜ ' + ' ｜ '.join(YAO7)]
        for z in ZHI:
            row = d['table'][y][z]
            L.append(f'{z}  ｜ ' + ' ｜ '.join(row[k]['xiu'] + (f'〔{row[k]["note"]}〕' if row[k]['note'] else '') for k in YAO7))
        L.append('')
    L += ['子时起宿（元×日禽七曜）：'] + [f'{y}元：' + '、'.join(f'{k}{v}' for k, v in d['zishi_by_yao'][y].items()) for y in '1234567']
    L += ['', '小注按（时支＋时禽）汇总：'] + [f'{k}：{"、".join(v)}' for k, v in sorted(d['annotation_by_shizhi_xiu'].items())]
    (DATA / 'B043-shiqin.txt').write_text('\n'.join(L) + '\n', encoding='utf8')


def txt_qinxing(d):
    L = ['B043《禽星易见》二十八禽（段 4–6、136–189 逐禽详解；段 3 赋注课名；段 13 吞啖；段 14–18 七元四将）',
         'AI 录入整理；创始人 2026-12-06 授权默认审定。机读见 B043-qinxing.json；本文件由 build.py 生成。', '']
    for r in d['xiu28']:
        L.append(f"{r['idx']:>2} {r['name']}｜{r['yao']}｜{r['qin']}｜元辰宫{r['yuanchen_gong']}｜{r['day_night_seg3']}｜{r['yinyang_seg254'] or '—'}｜{r['tian_name']} {r['star_count']}星｜{r['zodiac']}｜{r['fenye']}")
        L.append(f"    {r['kind']}；将星{r['jiangxing']}，用{r['yongshi']}；合{r['he']}；食{r['shi_tun']}；畏{r['wei']}；华盖{r['huagai']}；将星位{r['jiangxing_pos'] or '—'}；{r['wangshuai']}")
        L.append('    泊宫：' + '；'.join(f'{k}={v}' for k, v in r['bo'].items()) + (f"；高禽：{r['gaoqin_seg8_11']}" if r['gaoqin_seg8_11'] else '') + f"；性：{r['xing']}")
    L += ['', '七元四将：'] + [f"{q['yuan']}元 甲子{q['jiazi_xiu']}：" + '、'.join(f'{k}{v}' for k, v in q['si_jiang'].items()) for q in d['qiyuan']]
    L += ['歌：' + d['qiyuan_jiang_verse_seg17'], '', '赋注泊宫课名（段 3）：'] + [f"{b['xiu']}泊{b['gong']}：{b['ke']}" for b in d['fu_bo_seg3']]
    L += ['', '吞啖（段 13）：'] + d['tun_dan_seg13'] + ['', '说明：' + d['note']]
    (DATA / 'B043-qinxing.txt').write_text('\n'.join(L) + '\n', encoding='utf8')


def txt_duikan(d):
    L = ['B043《禽星易见》docx 与文渊阁本逐页对勘（S2 刻本 110 页覆盖、异文、漏文、图、表）',
         'AI 录入整理；创始人 2026-12-06 授权默认审定。机读见 B043-duikan.json；本文件由 build.py 生成。异文结论见 B043-yiwu.txt。', '']
    L += [f'{k}：{v}' for k, v in d['meta'].items()] + ['', '【逐页】PDF页｜版心｜类｜docx段｜状态｜首／末｜说明']
    for p in d['pages']:
        sg = '—' if not p.get('segs') else f"{p['segs'][0]}–{p['segs'][1]}"
        L.append(f"p{p['pdf']:03d}｜{p.get('banxin') or '—'}｜{p['kind']}｜{sg}｜{p['status']}｜{p.get('start') or ''}／{p.get('end') or ''}｜{p.get('note') or ''}")
    L += ['', '【异文】']
    L += [f"{v['id']} p{v['pdf']} 行{v['line']} 段{v['seg']}｜{v['kind']}｜{v['judge']}｜docx「{v['docx']}」｜刻本「{v['print']}」｜{v['note']}" for v in d['variants']]
    L += ['', '【docx 漏文（刻本有）】'] + [f"p{m['pdf']}｜{m['what']}｜{m['text']}" for m in d['missing_text']]
    L += ['', '【图】'] + [f"p{f['pdf']}｜{f['what']}｜{f['desc']}\n    " + '；'.join(f"{l['pos']}：{l['text']}" for l in f['labels']) for f in d['figures']]
    L += ['', '【表】'] + [f"p{t['pdf']}｜{t['what']}｜{t['cells']} 格｜不同 {t['diff']}｜{t['note']}" for t in d['tables']]
    (DATA / 'B043-duikan.txt').write_text('\n'.join(L) + '\n', encoding='utf8')


def txt_zhangtu(z):
    L = ['B043《禽星易见》七元时禽掌图（刻本 PDF 43–44）', 'AI 录入整理；创始人 2026-12-06 授权默认审定。机读见 B043-zhangtu.json；本文件由 build.py 生成。', '',
         z['meta']['note'], '', '支｜掌位｜将起日｜元｜该元日曜子时起宿']
    for zh, p in z['positions'].items():
        L.append(f"{zh}｜{p['finger']}｜{p.get('jiang', '—')}｜{p.get('yuan', '—')}｜{p.get('ri_zishi_xiu', '—')}")
    (DATA / 'B043-zhangtu.txt').write_text('\n'.join(L) + '\n', encoding='utf8')


def main():
    S = segs()
    assert len(S) == 281
    qx = json.load(open(DATA / 'B043-qinxing.json', encoding='utf8'))
    entries, rows = write_kb(S, qx)
    dk = json.load(open(DATA / 'B043-duikan.json', encoding='utf8'))
    z = write_zhangtu(dk)
    txt_shiqin(json.load(open(DATA / 'B043-shiqin.json', encoding='utf8')))
    txt_qinxing(qx)
    txt_generic('B043-shensha.txt', json.load(open(DATA / 'B043-shensha.json', encoding='utf8')),
                'B043《禽星易见》年月禽、锁泊、得地变化、八门、凶煞、贵人、四不知、天目地耳、横天伏断、天影日、十恶大败等（段 3、103–135、190–246、278）')
    txt_duikan(dk)
    txt_zhangtu(z)
    from collections import Counter
    print('条目', len(entries), '段', len(rows), Counter(r[2] for r in rows))


if __name__ == '__main__':
    main()
