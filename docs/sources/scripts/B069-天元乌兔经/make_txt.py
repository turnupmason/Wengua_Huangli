# B069 四份 JSON → 同名 .txt 人读版（S4）。用法：python -X utf8 -P -E make_txt.py
import json, os
D = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data'))
def J(n): return json.load(open(os.path.join(D, n + '.json'), encoding='utf8'))
def W(n, lines): open(os.path.join(D, n + '.txt'), 'w', encoding='utf8', newline='\n').write('\n'.join(lines) + '\n')
def head(d, title):
    return [title, '=' * 40, f"來源：{d.get('來源', '')}", f"審定：{d.get('審定', '')}", f"說明：{d.get('說明', '')}", '']
def flat(v, ind=''):
    out = []
    if isinstance(v, dict):
        for k, x in v.items():
            if isinstance(x, (dict, list)) and not (isinstance(x, list) and all(isinstance(i, (str, int)) for i in x)):
                out.append(f'{ind}{k}：'); out += flat(x, ind + '  ')
            else:
                out.append(f"{ind}{k}：{'、'.join(map(str, x)) if isinstance(x, list) else x}")
    elif isinstance(v, list):
        for x in v:
            if isinstance(x, (dict, list)): out.append(f'{ind}-'); out += flat(x, ind + '  ')
            else: out.append(f'{ind}- {x}')
    else: out.append(f'{ind}{v}')
    return out
SKIP = ('說明', '來源', '審定')

# 1 二十四山避伏吟检查表
d = J('B069-24shan-fuyin'); L = head(d, '二十四山避伏吟檢查表（陽宅秘旨書頁42–66）') + [f"用法：{d['用法（書頁66）']}", '']
L.append('每格：山星向星（兩位數，前山後向）＋卦名（山星下卦、向星上卦）；* 表示該格書有印誤，見行末。')
for r in d['山向']:
    L += ['', f"【{r['坐']}山{r['向']}向】書頁 {r['書頁']}　向首先天卦：{r['向首先天卦（書題）']}" + (f"　※{r['書印誤']}" if '書印誤' in r else ''),
          '運 | 向首 | 中宮 | 坐山 | 五寄宮']
    for v in r['九運']:
        cells, notes = [], []
        for lab in ('向首', '中宮', '坐山'):
            c = v[lab]; star = '*' if '書印誤' in c else ''
            cells.append(f"{c['宮']}{c['山星']}{c['向星']}{c['卦']}{star}")
            if star: notes.append(f"{lab}：{c['書印誤']}")
        L.append(f"{v['運']} | " + ' | '.join(cells) + f" | {v['五寄宮']}" + (f"　（{'；'.join(notes)}）" if notes else ''))
W('B069-24shan-fuyin', L)

# 2 客星 27 图
d = J('B069-kexing-27tu'); L = head(d, '三元九運年月客星加臨表（烏兔經直解書頁20–46，27 圖）') + [f"書局方位：{d['書局方位']}", '']
GRID = [['巽', '離', '坤'], ['震', '中', '兌'], ['艮', '坎', '乾']]
for g in d['圖']:
    L += [f"【{g['元']}第{g['圖']}圖】書頁 {g['書頁']}　年星 {g['年星（入中）']} 入中　年支組 {g['年支組']}",
          f"  書印年列：{g['書印年列（右起讀）']}", f"  本元該年星之年：{'、'.join(g['本元該年星之年（程序）'])}"]
    if '書注' in g: L.append(f"  書注：{g['書注']}")
    if '書印誤' in g: L.append(f"  書印誤：{g['書印誤']}")
    for row in GRID: L.append('    ' + '  '.join(f"{p}{g['年盤（各宮年星）'][p]}" for p in row))
    L.append('')
L.append('各宮月星（正月至十二月）：')
for grp, t in d['月星（各宮正月至十二月）'].items():
    L.append(f'  {grp}年：')
    for p, ms in t.items(): L.append(f"    {p}：{' '.join(map(str, ms))}")
W('B069-kexing-27tu', L)

# 3 乌兔、4 选择秘要与八宅
for n, title in (('B069-wutu', '天元烏兔經直解可計算部分（起日、起時、到方、斷訣、例題）'), ('B069-xuanze-bazhai', '選擇秘要諸表與八宅靜盤')):
    d = J(n); L = head(d, title)
    for k, v in d.items():
        if k in SKIP: continue
        if k.startswith('八宅'):
            L += [f'{k}：', f"  {v['說明']}"]
            for z, t in v['宅'].items():
                L.append(f"  【{z}】中{t['中']}　" + ' '.join(f'{p}{s}' for p, s in t['宮'].items()))
                for two, dan, yi, ji in t['斷']: L.append(f'    「{two}」{dan}；宜{yi}；忌{ji}')
                if '書印誤' in t: L.append(f"    ※{t['書印誤']}")
            continue
        L += [f'{k}：'] + flat(v, '  ') + ['']
    W(n, L)
print('B069 txt：4 份已寫')
