"""B018 整理本里黄历用不到的表（S3/S4）：杂占篇与理论篇的神诞、值年星辰，录成机读表并自检。

用法：python3 -X utf8 -P -E zazhan.py <仓库根> <玉匣记.docx>
写：docs/sources/data/B018-zazhan.json / .txt
  shichen  十二种时辰占（面热、眼跳……鹊噪，段 1909–1992）：每种 12 时辰
  yuqing   六十甲子日雨止（段 1791–1810）：60 格
  yuandan  元旦值十干（段 1749–1753）：10 格
  shendan  三元五腊圣诞（段 260–390）与十殿阎君圣诞（段 392–401）：月、日、神名
  zhinian  看男女值年星辰（段 413–457）：11–99 岁男女九曜
自检：格数；干支、时辰合法；值年星辰按九年一周（男 土水金太阳火计都太阴木罗睺，女隔五位）推得出。
这些表的条文属整理本（与刻本上卷对过的部分异文见 B018-huikan-yiwen.txt）；只录表格与短句。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import sys, os, re, json, zipfile
root, docx = sys.argv[1], sys.argv[2]
x = zipfile.ZipFile(docx).read('word/document.xml').decode()
P = [''] + [''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in re.findall(r'<w:p[ >].*?</w:p>', x, flags=re.S)]
assert len(P) == 2041
ZHI = '子丑寅卯辰巳午未申酉戌亥'
GAN = '甲乙丙丁戊己庚辛壬癸'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
FIX = str.maketrans({'已': '己', '末': '未', '成': '戊', '两': '雨'})

# 1) 时辰占：标题「杂占篇　占××法」后 6 段，每段两格「X时：……」
shichen = {}
i = 1909
while i <= 1992:
    m = re.match(r'杂占篇　占(.+?)法$', P[i])
    assert m, (i, P[i])
    cells = {}
    for k in range(1, 7):
        for z, t in re.findall(r'([子丑寅卯辰巳午未申酉戌亥])时[：:；]\s*(.+?)(?=[\s　]*[子丑寅卯辰巳午未申酉戌亥]时[：:；]|$)', P[i + k].strip()):
            cells[z] = t.strip('　 ')
    assert list(cells) == list(ZHI), (m[1], list(cells))
    shichen[m[1]] = {'段': f'{i}–{i + 6}', '时辰': cells}
    i += 7
assert len(shichen) == 12, list(shichen)

# 2) 六十甲子日雨止
yuqing = {}
for n in range(1791, 1811):
    for gz, t in re.findall(r'(\S{2})日[雨两][，；]?([^；;]+?)[；;。]', P[n].translate(FIX) + '；'):
        yuqing[gz.translate(FIX)] = t.strip()
yuqing = {k.replace('成', '戊'): v for k, v in yuqing.items()}
assert sorted(yuqing, key=JZ.index) == JZ, set(JZ) ^ set(yuqing)

# 3) 元旦值十干
yuandan = dict(re.findall(r'值([甲乙丙丁戊己庚辛壬癸])，([^；]+)', '；'.join(P[1749:1754])))
assert list(yuandan) == list(GAN), list(yuandan)

# 4) 神诞
MON = '正二三四五六七八九十'
shendan, mon = [], None
for n in list(range(260, 391)) + list(range(392, 402)):
    t = P[n].strip('　 ')
    m = re.match(r'^(正|二|三|四|五|六|七|八|九|十|十一|十二)月$', t)
    if m: mon = m[1]; continue
    m = re.match(r'^(?:(正|二|三|四|五|六|七|八|九|十|十一|十二)月)?\s*([初十廿二三前][一二三四五六七八九十]日|[初十廿二三][一二三四五六七八九十]?日至[^：:]+|三十日|二十日|十日)[：:；;](.+)$', t)
    if m:
        if m[1]: mon = m[1]
        shendan.append({'段': n, '月': mon, '日': m[2], '事': m[3]})
    elif shendan and not t.startswith('每'):
        shendan[-1]['事'] += t  # 续行
assert len(shendan) > 100 and all(s['月'] for s in shendan)

# 5) 值年星辰
STAR = ['土星', '水星', '金星', '太阳', '火星', '计都', '太阴', '木星', '罗喉']
zhinian = {}
for n in range(413, 458):
    for age, m_, f_ in re.findall(r'([一二三四五六七八九十]+)岁[：；:]\s*男(\S{2})，[女步文](\S{2})。', P[n].replace('士星', '土星')):
        zhinian[age] = (m_, f_)
def cn(s):
    d = {c: i for i, c in enumerate('零一二三四五六七八九')}
    if s == '十': return 10
    if '十' in s:
        a, b = s.split('十'); return (d[a] if a else 1) * 10 + (d[b] if b else 0)
    return d[s]
zn = {cn(k): v for k, v in zhinian.items()}
assert sorted(zn) == list(range(11, 100)), (len(zn), set(range(11, 100)) - set(zn))
FEM = ['火星', '木星', '太阴', '土星', '罗喉', '太阳', '金星', '水星', '计都']  # 女命九年一周（11 岁起）
bad = [a for a, (m_, f_) in zn.items() if m_ != STAR[(a - 11) % 9] or f_ != FEM[(a - 11) % 9]]
# 整理本段 432「四十九岁女太阳」、段 438「六十二岁男太阳」与周期不合；刻本上卷 PDF37 作「四九歲男金星女太陰」「六二歲男太陰女金星」，据刻本改
assert bad == [49, 62], bad
for a in bad: zn[a] = (STAR[(a - 11) % 9], FEM[(a - 11) % 9])
bad = [f'{a}岁（整理本误，据刻本 PDF37 改）' for a in bad]

out = {'note': 'B018 整理本杂占篇与理论篇非择日表；AI 录入整理；创始人 2026-12-06 授权默认审定',
       'shichen': shichen, 'yuqing': yuqing, 'yuandan': yuandan, 'shendan': shendan,
       'zhinian': {str(a): {'男': m_, '女': f_} for a, (m_, f_) in sorted(zn.items())}}
json.dump(out, open(os.path.join(root, 'docs/sources/data/B018-zazhan.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
L = [f'自检：时辰占 {len(shichen)} 种×12＝{12 * len(shichen)} 格；雨止 60 甲子全；元旦十干 10 格；神诞 {len(shendan)} 条；'
     f'值年星辰 11–99 岁 {len(zn)} 行，按九年一周推，不合 {len(bad)} 行{bad}', '']
for k, v in shichen.items():
    L.append(f'【占{k}法】（段 {v["段"]}）' + '；'.join(f'{z}：{t}' for z, t in v['时辰'].items()))
L += ['', '【六十甲子日雨止】' + '；'.join(f'{k}雨{v}' for k, v in yuqing.items()),
      '', '【元旦值十干】' + '；'.join(f'{k}：{v}' for k, v in yuandan.items()), '', '【神诞】']
L += [f'段{s["段"]}｜{s["月"]}月{s["日"]}｜{s["事"]}' for s in shendan]
L += ['', '【值年星辰】'] + [f'{a}岁｜男{m_}｜女{f_}' for a, (m_, f_) in sorted(zn.items())]
open(os.path.join(root, 'docs/sources/data/B018-zazhan.txt'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(L[0])
