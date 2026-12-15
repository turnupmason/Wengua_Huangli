# B045 刻本卷之一總鈐（PDF p13–p17，每页右半、左半各一干）逐格录入：六十日 × 干上十二神＝720 格。
# 底稿＝zongqian-base.ts 用起课引擎推出的三传（本书涉害法，另附 B044 见机察微法）；逐格对图后，
# 与推算不同的格照印录在 zongqian_yin.tsv（附类与结论），其余格印本与推算相同。
# 用法：python3 -X utf8 -P -E build_zongqian.py <zq-base.tsv> <zongqian_yin.tsv> <docs/sources/data 目录>
import json, os, sys
base, yin, out = sys.argv[1:4]
Z = "子丑寅卯辰巳午未申酉戌亥"; G = "甲乙丙丁戊己庚辛壬癸"
JI = dict(zip(G, '寅辰巳未巳未申戌亥丑'))
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
YE = '三四五六七'
PAGE = {g: (13 + i // 2, '右' if i % 2 == 0 else '左') for i, g in enumerate(G)}  # 甲 p13 右、乙 p13 左……癸 p17 左

B = {}
for l in open(base, encoding='utf-8'):
    d, pan, o, ke, c45, m45, c44, m44 = l.rstrip('\n').split('\t')
    o = int(o); B[d, Z[(Z.index(JI[d[0]]) + o) % 12]] = dict(o=o, 四课=ke, 推算=c45, 取法=m45, B044=c44, B044取法=m44)
assert len(B) == 720, len(B)

Y = {}
for l in open(yin, encoding='utf-8'):
    if l.startswith('#') or not l.strip(): continue
    days, sh, txt, kind, note = l.rstrip('\n').split('\t')
    for d in days.split('、'):
        assert (d, sh) in B and (d, sh) not in Y, (d, sh)
        Y[d, sh] = dict(印本=txt.strip(), 类=kind, 结论=note)

cells = []
for g in G:
    for o in range(12):
        sh = Z[(Z.index(JI[g]) + o) % 12]
        for i in range(60):
            d = G[i % 10] + Z[i % 12]
            if d[0] != g: continue
            b = B[d, sh]; y = Y.get((d, sh), {})
            p, half = PAGE[g]
            c = {'日': d, '干上神': sh, '天盘进位': b['o'], '刻本': f'PDF p{p} {half}半（叶{YE[p - 13]}{"前" if half == "右" else "后"}）',
                 '印本': y.get('印本', b['推算']), '推算': b['推算'], '取法': b['取法'], '类': y.get('类', '合'), '四课': b['四课']}
            if b['B044'] != b['推算']: c['B044见机察微'] = b['B044']
            if y: c['结论'] = y['结论']
            cells.append(c)

kinds = {}
for c in cells: kinds[c['类']] = kinds.get(c['类'], 0) + 1
obj = {'_title': '《六壬大全》卷之一總鈐（刻本逐格）', '_review': REVIEW,
       '_source': '刻本＝NLC892《秘藏大六壬大全善本》十三卷第1冊扫描 PDF（sha256 b40397ea…）p13–p17；推算＝apps/huangli/src/domain/liuren.ts（zongqian-base.ts）',
       '_note': '每页一干分右左两半（甲乙 p13……壬癸 p17），半页内按干上神十二组，组内小字标日支（或「四丙」「三壬」等计日数）后接三传。'
                '印本＝照刻本录；推算＝本书涉害法起课；类：合＝印本与推算同，余见结论。版心 p13–p16 题「總鈐」，p17 题「總錦」。',
       '统计': kinds, '需补扫': [f'{c["刻本"]} 干上{c["干上神"]}组 {c["日"]}' for c in cells if c['类'] == '不清'], '格': cells}
json.dump(obj, open(os.path.join(out, 'B045-zongqian.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

L = [f'# {obj["_title"]}', f'# {REVIEW}；机读版 B045-zongqian.json；生成脚本 docs/sources/scripts/B045-六壬大全/build_zongqian.py',
     f'# {obj["_note"]}', '# 格式：干上神（天盘进位）：日支 三传 …；〔〕内为印本与推算不同之处。', '',
     '统计：' + '　'.join(f'{k} {v}' for k, v in kinds.items()), '']
for g in G:
    p, half = PAGE[g]
    L.append(f'== 六{g}日　刻本 PDF p{p} {half}半（叶{YE[p - 13]}{"前" if half == "右" else "后"}）')
    for o in range(12):
        sh = Z[(Z.index(JI[g]) + o) % 12]
        row = []
        for c in cells:
            if c['日'][0] != g or c['干上神'] != sh: continue
            s = f'{c["日"][1]} {c["推算"]}'
            if c['类'] != '合': s += f'〔印本{c["印本"] or "缺"}·{c["类"]}〕'
            row.append(s)
        L.append(f'  干上{sh}（{o}）：' + '　'.join(row))
    L.append('')
L.append('结论')
seen = set()
for c in cells:
    if c['类'] == '合' or (c['干上神'], c['结论']) in seen: continue
    seen.add((c['干上神'], c['结论']))
    ds = '、'.join(x['日'] for x in cells if x['干上神'] == c['干上神'] and x.get('结论') == c['结论'])
    L.append(f'  {ds} 干上{c["干上神"]}：印本{c["印本"] or "缺"}，推算{c["推算"]}［{c["类"]}］{c["结论"]}')
open(os.path.join(out, 'B045-zongqian.txt'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(kinds)
