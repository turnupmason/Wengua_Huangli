# B052《备急千金要方》全书知识库生成：docs/knowledge/yunqi/B052/NN-卷X.md 与 00-覆盖清单.md。
# 用法：python -X utf8 -P -E build_kb.py <paras.tsv> <structure.json> <仓库根> [--jingjian]
# --jingjian：另生成精简稿 docs/knowledge/yunqi/B052-要点/（只收卷旨与篇要点，进典籍包）；全量稿 B052/ 留作底本，
#   由 apps/huangli/src/domain/dianjiClean.ts 的 HIDDEN_DOC 排除、不进 dist/kb（创始人 2026-12-14 D-0028 Q113 选 A）。
# 每段都有去向：篇题／篇目注写在篇标题下；论述、证候、禁忌、食治、脉法、针灸孔穴逐段照录原文；方剂按「方名｜主治｜组成要点（药名）｜用法时日禁忌」条目化。
# 人工写的卷旨与每篇要点、抽样核对，读 docs/sources/books/B052/yaodian/<卷>.md（格式见该目录 README.md），按篇起始段号插入。
import re, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from structure import load
from classify import classify, formulas

LIMIT = 78_000  # 单个 md 上限（字节），超了按篇切分
HEAD = """> **本书只作历史文献整理，不作医疗、用药建议。** 书中方药、针灸、服食、房中等内容是唐代医书原文的整理记录，不是治疗方案；就医请遵医嘱。
> AI 录入整理；创始人 2026-12-06 授权默认审定。底本：创始人交付 `备急千金要方.docx`（30 卷，13 282 段，sha256 `4f4d26ab…de8bbae5d8e720`），段号＝docx 段落序号（1 起），与 [盘点 B052](../../../sources/books/B052.md)、[时日整理稿](../B052-千金方时日.md) 同口径。
> 本文件由 `docs/sources/scripts/B052-备急千金要方/build_kb.py` 从原文逐段生成：论述类段落照录原文；方剂只列方名、主治、药名（去剂量）、用法中的时日禁忌句与夹注异文；卷旨、篇要点为人工整理。覆盖总表见 [00-覆盖清单](00-覆盖清单.md)。
"""


HEAD_JJ = """> **本书只作历史文献整理，不作医疗、用药建议。** 书中方药、针灸、服食、房中等内容是唐代医书原文的整理记录，不是治疗方案；就医请遵医嘱。
> AI 录入整理；创始人 2026-12-06 授权默认审定。底本与段号同 [盘点 B052](../../../sources/books/B052.md)。
> 本文件由 `docs/sources/scripts/B052-备急千金要方/build_kb.py --jingjian` 生成：只收各卷卷旨与各篇要点（人工整理）；逐段原文与方剂条目见底本 [B052/](../B052/00-覆盖清单.md)（不进 App）。时日禁忌见 [时日整理稿](../B052-千金方时日.md)。
"""


def md(s):
    return s.replace('|', '｜').replace('\n', ' ')


def load_yaodian(root):
    """读人工要点：{卷名: {'zhi': 卷旨文本, 'pian': {起段: [要点行]}, 'check': [抽样核对行]}}"""
    d = os.path.join(root, 'docs/sources/books/B052/yaodian')
    out = {}
    if not os.path.isdir(d):
        return out
    for fn in sorted(os.listdir(d)):
        if not fn.endswith('.md') or fn == 'README.md':
            continue
        cur = None; juan = None; rec = {'zhi': [], 'pian': {}, 'check': []}
        for line in open(os.path.join(d, fn), encoding='utf8'):
            line = line.rstrip('\n')
            m = re.match(r'^# (卷\S+)', line)
            if m:
                if juan:
                    out[juan] = rec
                juan = m.group(1); rec = {'zhi': [], 'pian': {}, 'check': []}; cur = 'zhi'; continue
            m = re.match(r'^## (\d+) ', line)
            if m:
                cur = int(m.group(1)); rec['pian'][cur] = []; continue
            if line.startswith('## 抽样核对'):
                cur = 'check'; continue
            if not line.strip():
                continue
            if cur == 'zhi':
                rec['zhi'].append(line)
            elif cur == 'check':
                rec['check'].append(line)
            elif cur is not None:
                rec['pian'][cur].append(line)
        if juan:
            out[juan] = rec
    return out


def pian_block(T, kind, F, p, yd, jj=False):
    s, e = p['start'], p['end']
    title = p['title']
    out = [f'### {title}（段 {s}–{e}）', '']
    if jj:  # 精简稿：只留人工要点
        pts = yd.get('pian', {}).get(s)
        return (out + pts + [''] if pts else []), None
    metas = [n for n in range(s, e + 1) if kind[n] in ('head', 'meta')]
    heads_meta = [f'段 {n}「{md(T[n])}」' for n in metas]
    out.append('篇题与篇目注：' + '；'.join(heads_meta) + '。')
    out.append('')
    pts = yd.get('pian', {}).get(s)
    if pts:
        out.append('**要点**（人工整理）')
        out.append('')
        out += pts
        out.append('')
    items = F.get(s, [])
    infor = set()
    for it in items:
        infor.update(range(it['start'], it['end'] + 1))
    lun = [n for n in range(s, e + 1) if kind[n] not in ('head', 'meta') and n not in infor]
    zj = [n for n in lun if kind[n] in ('zj', 'sub')]
    lun = [n for n in lun if kind[n] not in ('zj', 'sub')]
    if lun:
        out.append(f'**论述、证候、禁忌与条文**（逐段原文，{len(lun)} 段）')
        out.append('')
        out += [f'- 〔段 {n}〕{md(T[n])}' for n in lun]
        out.append('')
    if items:
        out.append(f'**方剂**（{len(items)} 条；组成只列药名，剂量与制法从略不录为建议；用法栏只录原文中的时日、禁忌、服时句）')
        out.append('')
        out.append('| 段 | 方名 | 主治 | 组成要点（药名） | 用法时日禁忌 |')
        out.append('|---|---|---|---|---|')
        for it in items:
            seg = f"{it['start']}" if it['start'] == it['end'] else f"{it['start']}–{it['end']}"
            comp = '、'.join(it['drugs'])
            if it['fwen']:
                comp = (comp + '；' if comp else '') + '方文：' + '。'.join(it['fwen'])
            if it['notes']:
                comp += '〔夾注：' + '；'.join(it['notes']) + '〕'
            usage = it['usage'] or '（原文用法无时日禁忌语）'
            out.append(f"| {seg} | {md(it['name'])} | {md(it['zhuzhi']) or '（见方名或前段）'} | {md(comp) or '（无药味行）'} | {md(usage)} |")
        out.append('')
    if zj:
        out.append(f'**针灸法**（逐段原文，{len(zj)} 段）')
        out.append('')
        out += [f'- 〔段 {n}〕{md(T[n])}' for n in zj]
        out.append('')
    return out, {'lun': len(lun), 'fang': len(items), 'fang_seg': len(infor), 'zj': len(zj), 'meta': len(metas)}


def main():
    jj = '--jingjian' in sys.argv
    a = [x for x in sys.argv[1:] if x != '--jingjian']
    T = load(a[0]); J = json.load(open(a[1], encoding='utf8')); root = a[2]
    kind = classify(T, J); F = formulas(T, J, kind); YD = load_yaodian(root)
    outdir = os.path.join(root, 'docs/knowledge/yunqi/B052' + ('-要点' if jj else ''))
    os.makedirs(outdir, exist_ok=True)
    for fn in os.listdir(outdir):
        if re.match(r'^\d\d[a-z]?-', fn) and fn != '00-覆盖清单.md':
            os.remove(os.path.join(outdir, fn))
    cover = []  # (卷, 篇, 段起, 段止, 文件, 统计)
    groups = [[J[0], J[1]]] + [[j] for j in J[2:]]  # 卷首并入卷一文件
    files = []
    for gi, g in enumerate(groups, 1):
        juan = g[-1]
        name = juan['juan'] + (juan['title'].split('（')[0] if juan['juan'] != '卷首' else '')
        name = f"{juan['juan']}-{juan['title'].split('（')[0]}"
        parts, cur, size = [], [], 0
        blocks = []
        for j in g:
            yd = YD.get(j['juan'], {})
            for p in j['pian']:
                b, st = pian_block(T, kind, F, p, yd, jj)
                blocks.append((j, p, b, st))
        # 切分
        for blk in blocks:
            bs = len('\n'.join(blk[2]).encode('utf8'))
            if cur and size + bs > LIMIT:
                parts.append(cur); cur, size = [], 0
            cur.append(blk); size += bs
        parts.append(cur)
        for k, part in enumerate(parts):
            suffix = '' if len(parts) == 1 else 'abcdefgh'[k]
            fn = f'{gi:02d}{suffix}-{name}.md'
            lo, hi = part[0][1]['start'], part[-1][1]['end']
            lines = [f"# B052《備急千金要方》{juan['juan']} {juan['title']}" + ('' if len(parts) == 1 else f'（之{"一二三四五六七八"[k]}）') + f'（段 {lo}–{hi}）', '', HEAD_JJ if jj else HEAD]
            if k == 0:
                for j in g:
                    yd = YD.get(j['juan'], {})
                    if yd.get('zhi'):
                        lines += [f"## {j['juan']} 卷旨（人工整理）", ''] + yd['zhi'] + ['']
            if len(parts) > 1:
                lines.append('本卷分 %d 个文件：' % len(parts) + '、'.join(
                    f'[{gi:02d}{"abcdefgh"[i]}](%s)' % f'{gi:02d}{"abcdefgh"[i]}-{name}.md' for i in range(len(parts))) + '。')
                lines.append('')
            lines.append('## 逐篇')
            lines.append('')
            for j, p, b, st in part:
                lines += b
                cover.append((j['juan'], p['title'], p['start'], p['end'], fn, st))
            if k == len(parts) - 1 and not jj:
                for j in g:
                    yd = YD.get(j['juan'], {})
                    if yd.get('check'):
                        lines += [f"## {j['juan']} 抽取抽样核对（人工对原文）", ''] + yd['check'] + ['']
            txt = '\n'.join(lines).rstrip() + '\n'
            open(os.path.join(outdir, fn), 'w', encoding='utf8').write(txt)
            files.append((fn, len(txt.encode('utf8'))))
    if jj:
        print('jingjian files', len(files), 'max', max(b for _, b in files), 'total', sum(b for _, b in files))
        return
    # 覆盖清单
    tot = {'lun': 0, 'fang': 0, 'fang_seg': 0, 'zj': 0, 'meta': 0}
    L = ['# B052《備急千金要方》覆盖清单（逐卷→篇→段区间，全部 13 282 段）', '', HEAD,
         '定位：交付本是 docx 转录本，没有页码；以「卷・篇・段号」定位（段号＝docx 段落序号，1 起）。交付本无空段（13 282 段全部有文字），故本表无「空白」行。',
         '每篇一行：段区间、去向文件、该篇各类段数。「题注」＝篇题与篇目注段；「论述」＝逐段照录的论述、证候、禁忌、条文、食治、脉法、孔穴段；「方剂」＝方剂条目数（所占段数）；「针灸」＝针灸法段。',
         '逐段核对：`docs/sources/scripts/B052-备急千金要方/check_cover.py` 从全部知识库文件中收集段号引用，核对 1–13282 每段恰被引用一次（结果见盘点「按 STANDARD 逐项」S2）。', '',
         '| 卷 | 篇 | 段 | 去向 | 题注 | 论述 | 方剂（段） | 针灸 |', '|---|---|---|---|---|---|---|---|']
    for juan, title, s, e, fn, st in cover:
        for k in tot:
            tot[k] += st[k]
        L.append(f"| {juan} | {md(title)} | {s}–{e} | [{fn}]({fn}) | {st['meta']} | {st['lun']} | {st['fang']}（{st['fang_seg']}） | {st['zj']} |")
    L += ['', f"合计：篇 {len(cover)}；题注 {tot['meta']} 段；论述 {tot['lun']} 段；方剂 {tot['fang']} 条（{tot['fang_seg']} 段）；针灸 {tot['zj']} 段；"
          f"总计 {tot['meta'] + tot['lun'] + tot['fang_seg'] + tot['zj']} 段。", '',
          '## 文件清单', '', '| 文件 | 字节 |', '|---|---|'] + [f'| [{f}]({f}) | {b} |' for f, b in files]
    L += ['', '互链：本书时日禁忌、人神、岁时的专题整理见 [B052-千金方时日.md](../B052-千金方时日.md)；表格数据见 `docs/sources/data/B052-*.json`（各附同名 .txt）。']
    open(os.path.join(outdir, '00-覆盖清单.md'), 'w', encoding='utf8').write('\n'.join(L) + '\n')
    print('files', len(files), 'max', max(b for _, b in files), 'total', sum(b for _, b in files))
    print(tot, sum(tot.values()) - tot['fang'])


if __name__ == '__main__':
    main()
