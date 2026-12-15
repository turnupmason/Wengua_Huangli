# B086《解梦大全》机读表自检。运行（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B086-解梦大全/check.py
# 查：①逐页日志覆盖 PDF 1–311 各一行、漏页 0；页脚印的书页码＝PDF−16；
#     ②每页「新开条目数」＝该页条目表行数，逐页合计＝总数；
#     ③条目与目录逐条对：下篇各部按标题多重集合相等，上篇按顺序相等；
#     ④PDF 页单调不减、字母部先后不倒退、每部条目都在该部页段内；
#     ⑤拼音首字母：条目名首字（GB2312 一级字按拼音排）与所在部相符，不符的须在 PY_OK 里写明原因；
#     ⑥同名重复都在 bei 注明；⑦参见指向的条目存在；⑧要点 ≤30 字、无空项；
#     ⑨JSON 与 build.py 重跑结果一致；⑩与 B097《周公解梦》同象征对照条数（只列，不判对错）。
import json, sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build import DATA, build  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8')
out = build()
xz, tm, ml, ye, dz = out['xiangzheng'], out['tiaomu'], out['mulu'], out['yeye'], out['duizhao']
bad = []
ORDER = 'ABCDEFGHJKLMNPQRSTWXYZ'

# ① 逐页覆盖
pdfs = [p['pdf'] for p in ye]
if pdfs != list(range(1, 312)): bad.append(f'逐页日志不是 1–311 各一行：缺 {sorted(set(range(1, 312)) - set(pdfs))}，重 {[k for k, v in Counter(pdfs).items() if v > 1]}')
foot = [p for p in ye if p['shuye'] is not None]
for p in foot:
    if p['shuye'] != p['pdf'] - 16 and not (p['pdf'] <= 16): bad.append(f"p{p['pdf']} 页脚 [{p['shuye']}] ≠ PDF−16")
zt = Counter(p['zt'] for p in ye)

# ② 逐页条数
cnt = Counter(e['pdf'] for e in xz + tm)
for p in ye:
    if p['n'] != cnt.get(p['pdf'], 0): bad.append(f"p{p['pdf']} 日志 n={p['n']}，条目表 {cnt.get(p['pdf'], 0)}")
if sum(p['n'] for p in ye) != len(xz) + len(tm): bad.append('逐页合计 ≠ 条目总数')
for e in xz + tm:
    if e['shuye'] is not None and e['shuye'] != e['pdf'] - 16: bad.append(f"{e['ming']} 书页 {e['shuye']} ≠ p{e['pdf']}−16")

# ③ 与目录对
tocx = [m for m in ml if m['pian'] == '下']
toct = [m for m in ml if m['pian'] == '上']
for b in ORDER:
    a = Counter(e['biaoti'] for e in xz if e['bu'] == b)
    t = Counter(m['biaoti'] for m in tocx if m['bu'] == b)
    if a != t: bad.append(f'下篇 {b} 部与目录不合：正文多 {dict(a - t)}，目录多 {dict(t - a)}')
body_t = [e['ming'] for e in tm if e['bu'] not in ('导', '下导')]
if body_t != [m['biaoti'] for m in toct]:
    bad.append('上篇条目与目录顺序不合：' + str([(i, x, y) for i, (x, y) in enumerate(zip(body_t, [m['biaoti'] for m in toct])) if x != y][:5]))
# 目录印的各部起始书页＝该部首条所在书页
for pian, es in (('下', xz), ('上', [e for e in tm if e['bu'] in ORDER])):
    for b in ORDER:
        bs = [e for e in es if e['bu'] == b]
        ts = {m['buye'] for m in ml if m['pian'] == pian and m['bu'] == b}
        if bs and ts != {bs[0]['pdf'] - 16}: bad.append(f'{pian}篇 {b} 部目录起页 {ts} ≠ 正文 {bs[0]["pdf"] - 16}')

# ④ 单调、部序
for name, es in (('下篇', xz), ('上篇', tm)):
    for x, y in zip(es, es[1:]):
        if y['pdf'] < x['pdf']: bad.append(f"{name} 页码倒退：{x['ming']} p{x['pdf']} → {y['ming']} p{y['pdf']}")
        if x['bu'] in ORDER and y['bu'] in ORDER and ORDER.index(y['bu']) < ORDER.index(x['bu']):
            bad.append(f"{name} 部序倒退：{x['ming']}({x['bu']}) → {y['ming']}({y['bu']})")
    for e in es:
        if 'pdfzhi' in e and e['pdfzhi'] < e['pdf']: bad.append(f"{e['ming']} 止页早于起页")


# ⑤ 拼音首字母（GB2312 一级汉字 B0A1–D7F9 按拼音排序）
BOUND = [(0xB0A1, 'A'), (0xB0C5, 'B'), (0xB2C1, 'C'), (0xB4EE, 'D'), (0xB6EA, 'E'), (0xB7A2, 'F'), (0xB8C1, 'G'), (0xB9FE, 'H'),
         (0xBBF7, 'J'), (0xBFA6, 'K'), (0xC0AC, 'L'), (0xC2E8, 'M'), (0xC4C3, 'N'), (0xC5B6, 'O'), (0xC5BE, 'P'), (0xC6DA, 'Q'),
         (0xC8BB, 'R'), (0xC8F6, 'S'), (0xCBFA, 'T'), (0xCDDA, 'W'), (0xCEF4, 'X'), (0xD1B9, 'Y'), (0xD4D1, 'Z'), (0xD7FA, None)]


# GB2312 二级字（按部首排）本书条目首字用到的，手注拼音首字母
PY2 = dict(zip('匕跛蝙轭橄骷鳗冥沐螃狩骰莴蜥鼹鹦熨蟑侏噩', 'BBBEGKMMMPSTWXYYYZZE'))


def py(ch):
    if ch.isascii(): return ch.upper()
    if ch in PY2: return PY2[ch]
    try:
        b = ch.encode('gb2312')
    except UnicodeEncodeError:
        return None
    if len(b) != 2: return None
    c = b[0] * 256 + b[1]
    for (lo, l), (hi, _) in zip(BOUND, BOUND[1:]):
        if lo <= c < hi: return l
    return None  # 二级字（按部首排），查不出


# 首字拼音与部不符、但有理由的（多音字、二级字、标题以「梦中」「《」等起头）
PY_OK = {
    '梦中屏住呼吸': '多音字，屏 bǐng（GB2312 按 píng 排）归 B',
    '重复的梦': '多音字，重 chóng（GB2312 按 zhòng 排）归 C',
    '重生': '多音字，重 chóng 归 C',
}


def key(m):  # 上篇「梦的…」「梦见…」「梦中（的）…」多按后面的词归部，个别按「梦」归 M（两样都认）
    m = m.lstrip('《「“')
    for pre in ('梦中的', '梦的', '梦见', '梦中'):
        if m.startswith(pre): return m[len(pre):]
    return m


pyx = []
for e in xz:
    k = key(e['ming'])
    l = py(k[0])
    if l != e['bu'] and e['ming'] not in PY_OK: pyx.append(f"{e['ming']}(p{e['pdf']},{e['bu']}部,首字{l or '二级字'})")
for e in tm:
    if e['bu'] not in ORDER: continue
    k = key(e['ming'])
    l = py(k[0])
    if e['bu'] == 'M' and e['ming'].startswith('梦'): l = 'M'
    if l != e['bu'] and e['ming'] not in PY_OK: pyx.append(f"上篇:{e['ming']}(p{e['pdf']},{e['bu']}部,首字{l or '二级字'})")

# ⑥ 同名重复
dup = {k: v for k, v in Counter(e['ming'] for e in xz).items() if v > 1}
for e in xz:
    if e['ming'] in dup and '重复' not in e.get('bei', ''): bad.append(f"{e['ming']} p{e['pdf']} 同名重复未注明")
dupt = {k: v for k, v in Counter(m['biaoti'] for m in tocx).items() if v > 1}
if set(dup) != {k.removeprefix('梦见') for k in dupt}: bad.append(f'同名重复与目录不合：正文 {dup}，目录 {dupt}')

# ⑦ 参见
names = {e['ming'] for e in xz} | {e['ming'] for e in tm}
for e in xz + tm:
    for j in e.get('jian', []):
        if j not in names: bad.append(f"{e['ming']} 参见「{j}」不存在")

# ⑧ 要点
for e in xz + tm:
    if not e['yao'] or len(e['yao']) > 30: bad.append(f"{e['ming']} 要点长 {len(e['yao'])}")
    if not e['ming']: bad.append(f"p{e['pdf']} 空条目名")

# ⑨ 与入库 JSON 一致
for key, es in out.items():
    fn = 'duizhao-B097' if key == 'duizhao' else key
    if json.loads((DATA / f'B086-{fn}.json').read_text(encoding='utf-8'))['entries'] != es: bad.append(f'B086-{fn}.json 不是 build.py 当前结果，请重跑')

print(f'逐页：{len(ye)} 页，状态 {dict(zt)}；有页脚码 {len(foot)} 页，正文页脚全等于 PDF−16')
print(f'条目：下篇 {len(xz)}（目录 {len(tocx)}），上篇 {len(tm)}（导论 1＋主题 {len(body_t)}〔目录 {len(toct)}〕＋下篇解梦简介 1），逐页合计 {sum(p["n"] for p in ye)}')
print('下篇各部：' + ' '.join(f'{b}{sum(e["bu"] == b for e in xz)}' for b in ORDER))
print(f'同名重复：{dup}；带参见 {sum("jian" in e for e in xz + tm)} 条；带英文 {sum("en" in e for e in xz + tm)} 条；带「疑：」{sum("疑" in e.get("bei", "") for e in xz + tm)} 条')
print(f'拼音首字母与部不符（未列理由）{len(pyx)} 条：' + '、'.join(pyx))
print(f'与 B097《周公解梦》同象征：{len(dz)} 个（{sum(len(d["b097"]) for d in dz)} 句 B097 条目）')
print('\n'.join(bad) if bad else '自检通过')
sys.exit(1 if bad or pyx else 0)
