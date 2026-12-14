# B084 各机读 json 生成同名人读 .txt（S4）。内容逐项取自 json，不另加工；改 json 后重跑本脚本。
# 用法：python3 -X utf8 -P -E docs/sources/scripts/B084-择吉通书/build_txt.py
# 写：docs/sources/data/B084-rili.txt、B084-jiri.txt、B084-tables.txt、B084-tables-buqi.txt
import json, os
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
D = os.path.join(REPO, 'docs', 'sources', 'data')
SRC = '张清邦编著《择吉通书 1984—2043》，中国统计出版社 1993 年 4 月第 1 版（台账 B084）；书页＝PDF 页−12'
ld = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))


def head(name, title):
    return [f'# {title}', f'# 出处：{SRC}',
            f'# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {name}.json；生成脚本 docs/sources/scripts/B084-择吉通书/build_txt.py', '']


def write(name, lines):
    p = os.path.join(D, name + '.txt')
    open(p, 'w', encoding='utf-8').write('\n'.join(lines).rstrip() + '\n')
    print('wrote', p, len(lines), 'lines')


def fmt(v):
    if isinstance(v, list): return '、'.join(fmt(x) for x in v) if all(not isinstance(x, (list, dict)) for x in v) else ' ｜ '.join(fmt(x) for x in v)
    if isinstance(v, dict): return '；'.join(f'{k}：{fmt(x)}' for k, x in v.items())
    return '' if v is None else str(v)


def render(key, v, depth=2):
    """通用表格渲染：columns+rows 成行；dict 逐键；list of list 逐行。"""
    out = [f"{'#' * depth} {key}"]
    if isinstance(v, dict):
        cols = v.get('columns')
        for k, x in v.items():
            if k == 'columns': continue
            if k == 'rows' and isinstance(x, list):
                if cols: out.append('  ' + '｜'.join(cols))
                out += ['  ' + '｜'.join(fmt(c) for c in r) if isinstance(r, list) else '  ' + fmt(r) for r in x]
            elif k == 'rows' and isinstance(x, dict):
                if cols: out.append('  （行）｜' + '｜'.join(cols))
                out += [f'  {rk}｜' + '｜'.join(fmt(c) for c in rv) if isinstance(rv, list) else f'  {rk}：{fmt(rv)}' for rk, rv in x.items()]
            elif isinstance(x, dict) and any(isinstance(y, (dict, list)) for y in x.values()) and k not in ('table',):
                out += render(k, x, depth + 1)
            elif isinstance(x, list) and x and all(isinstance(r, list) for r in x):
                out.append(f'  {k}：')
                out += ['    ' + '｜'.join(fmt(c) for c in r) for r in x]
            elif isinstance(x, dict):
                out.append(f'  {k}：')
                out += [f'    {a}：{fmt(b)}' for a, b in x.items()]
            else:
                out.append(f'  {k}：{fmt(x)}')
    elif isinstance(v, list):
        out += ['  ' + ('｜'.join(fmt(c) for c in r) if isinstance(r, list) else fmt(r)) for r in v]
    else:
        out.append('  ' + fmt(v))
    return out + ['']


# ---------------------------------------------------------------- 卷首、插页表
for name, title in (('B084-tables', 'B084《择吉通书》卷首与插页表格（历表以外，逐格录入）'), ('B084-tables-buqi', 'B084《择吉通书》补录表格（目录、六十甲子、纪月干支、历代表、行星、人种、二十四孝、方位、纪元）')):
    T = ld(name + '.json')
    L = head(name, title) + [f"范围：{T['meta'].get('scope', '')}", '']
    for k, v in T.items():
        if k == 'meta': continue
        L += render(k, v)
    write(name, L)

# ---------------------------------------------------------------- 逐日表
R = ld('B084-rili.json')
C = R['columns']; ix = {c: i for i, c in enumerate(C)}
L = head('B084-rili', f"B084《择吉通书》逐日表（{R['meta']['first']}—{R['meta']['last']}，{R['meta']['rows']} 日）") + [
    R['meta']['note'], '每行：公历｜星期｜农历｜干支｜五行（纳音）｜建除｜天星（宿）｜子时干支｜吉日｜忌宜｜节气栏｜〔书印异于推算〕', '']
cur = None
for r in R['rows']:
    key = (r[ix['农历月(书)']], r[ix['PDF页']], r[ix['半页']])
    if key != cur:
        cur = key
        L += ['', f"## {r[0][:4]} {key[0]}（PDF p{key[1]}{'左' if key[2] == 'L' else '右'}，书页 {key[1] - 12}）"]
    cells = [r[ix[c]] for c in ('公历', '星期', '农历', '干支', '五行', '建除', '天星', '时辰', '吉日', '忌宜', '节气(书)')]
    s = '  ' + '｜'.join(x if x != '' else '　' for x in cells)
    if r[ix['书印异于推算']]: s += f"〔书印异于推算 {r[ix['书印异于推算']]}〕"
    L.append(s)
write('B084-rili', L)

# ---------------------------------------------------------------- 年首、月首、标注、校勘
J = ld('B084-jiri.json')
L = head('B084-jiri', 'B084《择吉通书》年首、月首、吉日与忌葬标注、节气核对、逐格校勘') + [fmt(J['meta']), '']
L += ['## 一、年首（60 年；书印／推算；不合项）']
for y in J['years']:
    L.append(f"  {y['year']} {y['ganzhi']}（PDF p{y['pdf_page']}，书页 {y['book_page']}）{y['title']}")
    L.append('    书印：' + fmt(y['book']))
    L.append('    推算：' + fmt(y['calc']))
    if y['mismatch']: L.append('    不合：' + fmt(y['mismatch']))
L += ['', '## 二、月首定局（各月 60 年最多见之文）']
for k, v in J['month_canon'].items():
    L.append(f"  {k}月（{v['instances']} 次）：" + fmt({a: b for a, b in v['text_fields'].items() if b is not None}))
L += ['', f"## 三、742 个月（标题、起讫、页、异文）"]
for m in J['months']:
    s = f"  {m['year']} {m['title']}｜{m['first']}—{m['last']}｜PDF p{m['pdf_page']}{'左' if m['side'] == 'L' else '右'}（书页 {m['book_page']}）"
    if m.get('note'): s += f"｜注：{m['note']}"
    if m.get('text_variants'): s += f"｜异文：{fmt(m['text_variants'])}"
    L.append(s)
L += ['', f"## 四、吉日与忌葬标注（{len(J['marks'])} 个）"]
by = {}
for m in J['marks']: by.setdefault(m['d'][:4], []).append(m['d'][5:] + ('' if m['ji'] == '吉' else f"〔{m['ji']}〕") + (f"〔{m['yi']}〕" if m['yi'] else ''))
L += [f'  {y}（{len(v)}）：' + ' '.join(v) for y, v in by.items()]
L += ['', '## 五、错位格（不是标注）'] + ['  ' + fmt(x) for x in J['misplaced_cells']]
L += ['', f"## 六、节气核对（{len(J['jieqi_check'])} 个；推算交节｜书印日｜书印｜状态）"]
L += [f"  {x['d']} {x['name']}｜推算 {x['calc_time']} {x['calc_zhi']}｜书 {x.get('book_d') or '—'}｜{x.get('book') or '漏印'}｜{x['status']}" for x in J['jieqi_check']]
L += ['', f"## 七、节气栏其他字（三伏、寒食等，{len(J['jieqi_column_other'])} 个）"]
L += [f"  {x['d']}｜书印 {x['book']}｜推算 {x['calc_extra'] or '—'}" + (f"｜{x['note']}" if x['note'] else '') for x in J['jieqi_column_other']]
L += ['', f"## 八、逐格校勘（{len(J['diffs'])} 条；书印→推算；glyph＝字形残坏，content＝内容错）"]
L += [f"  {d['d']}｜{d['col']}｜{d['book']}→{d['expected']}｜{d['kind']}" + (f"｜{d['note']}" if d.get('note') else '') for d in J['diffs']]
L += ['', '## 九、作者选法反推（selection_fit）'] + [f'  {k}：{fmt(v)}' for k, v in J['selection_fit'].items()]
L += ['', '## 十、忌葬标注（zang_fit）', '  ' + fmt(J['zang_fit'])]
L += ['', f"## 十一、逐页记录（page_notes，{len(J['page_notes'])} 条，录入时原记）"] + [f"  {x['year']} p{x['pdf_page']}：{x['note']}" for x in J['page_notes']]
L += ['', f"## 十二、读不清与存疑（uncertain，{len(J['uncertain'])} 条，录入时原记；逐条结论见 docs/sources/books/B084/yiwu.md「读不清与存疑」节）"]
L += [f"  #{i} {u['year']}：{u['text']}" for i, u in enumerate(J['uncertain'])]
write('B084-jiri', L)
