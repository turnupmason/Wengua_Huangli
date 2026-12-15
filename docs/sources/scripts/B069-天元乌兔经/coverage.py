# B069 S1 页码对应＋S2 逐半页覆盖表：生成 docs/sources/books/B069/页码与覆盖.md，并断言 180 半页、漏 0
# 页码依据：2026-12-14 逐页看 render.py sheets 拼图（每页标 PDF 页号）所见页脚／页角书页数字；分部起止看扉页、目录与篇题。
# 用法：python -X utf8 -P -E coverage.py
import os
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(H, '..', '..', 'books', 'B069', '页码与覆盖.md'))
CN = lambda n: ''.join('〇一二三四五六七八九'[int(c)] for c in str(n))
# 三部分：(名, 首书页所在半页, 末书页所在半页, 书页数)；同一部分内 PDF 页 k 的右半＝2k−a、左半＝2k−a+1
PARTS = [('阳宅秘旨', (2, 'L'), (35, 'R'), 66, 4), ('选择秘要', (37, 'L'), (59, 'L'), 45, 74), ('天元乌兔经直解', (62, 'L'), (89, 'R'), 54, 124)]
NONTEXT = {(0, 'R'): '封面（书名、孔昭苏编著、集文书局印行）', (0, 'L'): '扉页「一、阳宅秘旨」', (1, 'R'): '空白', (1, 'L'): '阳宅秘旨目录',
           (2, 'R'): '空白', (35, 'L'): '扉页「二、选择秘要」', (36, 'R'): '空白', (36, 'L'): '选择秘要目录', (37, 'R'): '空白',
           (60, 'R'): '空白', (60, 'L'): '扉页「三、天元乌兔经直解」', (61, 'R'): '空白', (61, 'L'): '天元乌兔经直解目录', (62, 'R'): '空白',
           (89, 'L'): '空白（只有网站水印）'}
# 各篇起止书页 → 知识库整理稿小节（docs/knowledge/zeri/B069-天元乌兔经.md）
SEC = {'阳宅秘旨': [(1, 2, '自序', '1.1'), (3, 13, '蒋公天元五歌论阳宅', '1.2'), (13, 14, '天元余义·三阳宅辨', '1.3'), (15, 20, '天元八宅序（阳宅天元赋）', '1.4'),
                 (21, 22, '阳宅指南', '1.5'), (23, 31, '阳宅三十则', '1.6'), (31, 36, '流年九星断诀', '1.7'), (36, 39, '宅运新案出刊因缘', '1.8'),
                 (39, 41, '立向须知', '1.9'), (42, 65, '二十四山避伏吟检查表', '1.10＋B069-24shan-fuyin'), (66, 66, '检查表用法', '1.10')],
       '选择秘要': [(1, 23, '天元五歌第五·论选择注释', '2.1'), (23, 23, '五黄会力士', '2.2'), (24, 26, '浑天宝鉴自叙', '2.3'), (26, 37, '天星择日论', '2.4'),
                 (38, 42, '节录姜汝皋从师随笔', '2.5'), (42, 43, '年家三煞', '2.6'), (43, 44, '暗建煞', '2.7'), (44, 45, '戊己都天及夹煞', '2.8')],
       '天元乌兔经直解': [(1, 3, '选择赋', '3.1'), (3, 5, '选择秘诀歌', '3.2'), (6, 11, '乌兔太阳起日诀法', '3.3＋B069-wutu'), (11, 12, '遁太阳／太阴时捷诀', '3.4'),
                   (12, 14, '日上起时诀法', '3.4'), (15, 17, '太阳到方诀法、又一起例歌诀、九宫掌', '3.5'), (18, 20, '用罗睺当值各星断诀', '3.6'),
                   (20, 46, '三元九运年月客星加临表（27 图）', '3.7＋B069-kexing-27tu'), (47, 54, '八宅静盘图（8 宅）', '3.8＋B069-xuanze-bazhai')]}
rows = {}
for name, (k0, t0), (k1, t1), n, a in PARTS:
    for k in range(k0, k1 + 1):
        for t in 'RL':
            bp = 2 * k - a + (t == 'L')
            if 1 <= bp <= n: rows[(k, t)] = (name, bp)
    assert rows[(k0, t0)][1] == 1 and rows[(k1, t1)][1] == n, name
    assert sorted(b for (nm, b) in rows.values() if nm == name) == list(range(1, n + 1)), name
for key in NONTEXT: assert key not in rows, key
allh = [(k, t) for k in range(90) for t in 'RL']
missing = [h for h in allh if h not in rows and h not in NONTEXT]
assert not missing and len(rows) + len(NONTEXT) == 180, missing
blank = [h for h, v in NONTEXT.items() if v.startswith('空白')]
L = ['# B069 页码对应与逐半页覆盖表', '',
     '> 生成：`docs/sources/scripts/B069-天元乌兔经/coverage.py`（2026-12-14）。PDF 页号 0 起算；每个 PDF 页是摊开的两书页，R＝右半（先读）、L＝左半。',
     '> 页码依据：逐页看 `render.py … sheets` 拼图（每张四个 PDF 页、标页号），读各半页页角的书页数字（汉字数字，右半在右上或右下角，左半在左下角），与下表公式逐页相符；无页码的封面、扉页、目录、空白页单列。**AI 录入整理；创始人 2026-12-06 授权默认审定。**', '',
     '## 一、页码对应（S1）', '',
     '| 部分 | 书页 | PDF 半页 | 公式（PDF 页 k） | 页脚核对 |', '|---|---|---|---|---|']
for name, (k0, t0), (k1, t1), n, a in PARTS:
    L.append(f'| {name} | 1–{n} | {k0}{t0}–{k1}{t1} | 右半＝2k−{a}，左半＝2k−{a - 1} | {n} 页逐页看过，全合 |')
L += ['', '无书页的半页：' + '；'.join(f'{k}{t} {v}' for (k, t), v in sorted(NONTEXT.items())) + '。',
      f'合计：书页 {66 + 45 + 54} ＋ 无书页 {len(NONTEXT)}（其中空白 {len(blank)}）＝ {len(rows) + len(NONTEXT)} 个半页＝90 PDF 页×2。', '',
      '## 二、逐半页覆盖（S2）', '',
      '状态：「已录」＝该页全部知识点已收入知识库整理稿对应小节或机读数据；「空白」＝无内容；「目录已录」＝目录条目已录在整理稿各部分开头。', '',
      '| PDF 半页 | 部分 | 书页 | 内容 | 去向（整理稿小节／数据） | 状态 |', '|---|---|---|---|---|---|']
for h in allh:
    k, t = h
    if h in NONTEXT:
        v = NONTEXT[h]; st = '空白' if v.startswith('空白') else ('目录已录' if '目录' in v else '已录')
        L.append(f'| {k}{t} | — | — | {v} | {"各部分开头" if "目录" in v else "—"} | {st} |')
    else:
        name, bp = rows[h]
        secs = [s for s in SEC[name] if s[0] <= bp <= s[1]]
        assert secs, (h, name, bp)
        L.append(f'| {k}{t} | {name} | {bp}（{CN(bp)}） | {"；".join(s[2] for s in secs)} | {"；".join(s[3] for s in secs)} | 已录 |')
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf8', newline='\n').write('\n'.join(L) + '\n')
print(f'B069 覆盖：180 半页＝书页 {len(rows)}＋无书页 {len(NONTEXT)}（空白 {len(blank)}），漏 0；写出 {OUT}')
