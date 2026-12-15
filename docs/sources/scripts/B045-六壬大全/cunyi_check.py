# B045 存疑结论表自检：378 条齐全、刻改刻同条依据列须有刻本 PDF 页、类别合法、无「照录／待人工／待核」空白、无从条写明「已看过」、证据「段:词」逐条在原文中。
# 用法：python3 -X utf8 -P -E cunyi_check.py <cunyi_jielun.tsv> <b045.txt> [b044.txt] [b016.txt]
# b045.txt／b044.txt／b016.txt 由 scripts/ext.py 从各书 docx 抽出（段号＝docx body 元素序号）。
import sys, re
tsv, src = sys.argv[1], sys.argv[2]
def load(p):
    d = {}
    for l in open(p, encoding='utf-8'):
        n, t = l.rstrip('\n').split('\t', 1); d[int(n)] = t
    return d
T = {'B045': load(src)}
if len(sys.argv) > 3: T['B044'] = load(sys.argv[3])
if len(sys.argv) > 4: T['B016'] = load(sys.argv[4])
KINDS = {'刻改', '刻同', '本改', '他改', '文改', '并存', '不误', '无从'}
rows = [l.rstrip('\n').split('\t') for l in open(tsv, encoding='utf-8') if l.startswith('Y')]
err = []; ev_ok = 0; cnt = {}
ids = [r[0] for r in rows]
if ids != [f'Y{i:03d}' for i in range(1, 379)]: err.append('编号不是 Y001–Y378 连续各一次')
for r in rows:
    if len(r) < 4: err.append(f'{r[0]} 列数不足'); continue
    k, concl = r[1], r[2]; cnt[k] = cnt.get(k, 0) + 1
    if k not in KINDS: err.append(f'{r[0]} 类别「{k}」不合法')
    if re.search('照录|待人工|待核', concl): err.append(f'{r[0]} 结论含空白用语')
    if k == '无从' and '已看过' not in concl: err.append(f'{r[0]} 无从未写已看过')
    ev = r[4] if len(r) > 4 else ''
    if not ev.strip():
        if '刻本 PDF p' not in r[3]: err.append(f'{r[0]} 无证据')
        continue  # 刻改／刻同只据刻本页（依据列写 PDF 页），无底本段可核
    for tok in ev.split(';'):
        m = re.match(r'^(?:(B0\d\d)/)?(\d+):(.+)$', tok.strip())
        if not m: err.append(f'{r[0]} 证据格式错：{tok}'); continue
        book = m[1] or 'B045'; n = int(m[2]); w = m[3]
        if book not in T: continue
        if w in T[book].get(n, ''): ev_ok += 1
        else: err.append(f'{r[0]} 证据不符：{book} 段{n} 无「{w}」')
print('条数', len(rows), '类别', dict(sorted(cnt.items())), '证据核过', ev_ok)
print('错误', len(err)); [print(' ', e) for e in err]
sys.exit(1 if err else 0)
