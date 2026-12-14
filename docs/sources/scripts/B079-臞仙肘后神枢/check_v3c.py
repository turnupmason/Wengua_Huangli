"""B079 3.pdf p30–p47（通天策后半、和天倪、保合太和章）机读表与核定稿自检（S5，分叉 V3c，2026-12-14）。
python3 -X utf8 -P -E docs/sources/scripts/B079-臞仙肘后神枢/check_v3c.py
查：格数；干支／地支／月份合法；可推的格与推法比对（建延生醮六十甲子分割、得病「不宜时」＝日支后一位、
忌请客往来逐对相冲、会客月方＝月三合局方、验贼色＝十干五行色）；与已收他书互核（圣心 B007/B008，
天火 B007、龙虎忌修斋与圣心宜会客 B085，彭祖酉不会客 B007 卷三十五）；核定稿 yiwu-v3c.md 编号连续、
五类统计、正文与 JSON 每条疑处都有结论。全部断言通过打印「自检通过」；已知原书出入逐条打印，不当错误。"""
import json, pathlib, re, sys, csv
sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs' / 'sources' / 'data'
def J(n): return json.loads((DATA / n).read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
chong = lambda a, b: (Z.index(a) - Z.index(b)) % 12 == 6
known = []

t, h, b = J('B079-tongtian.json'), J('B079-hetianni.json'), J('B079-baohe.json')

# 1 格数
yu = t['占羽毛所干之兆_p33']; assert len(yu) == 30 and all(len(r) == 2 and all(r) for r in yu)
dx = t['dan_xi_zhan_niao']; assert all(list(dx[k])[:5] == list('黄白青赤黑') for k in ('早晨', '日中', '日暮'))
ym = t['ya_ming']; assert ym['_cols'] == ['寅卯', '辰巳', '午', '未申', '酉']
D8 = ['正东', '东南', '正南', '西南', '正西', '西北', '正北', '东北']
assert all(len(ym[d]) == 5 for d in D8)
assert list(t['zhi_ri_jian_guai']) == list(Z) and list(t['shi_wuse_guai']) == list(Z)
assert list(t['jianchu_jian_guai']) == list('建除满平定执破危成收开闭')
assert len(t['见怪_p34']) == 18 and len(t['火灾_p36']) == 17
assert list(h['shigan_bu_wei']) == ['甲乙', '丙丁', '戊己', '庚辛', '壬癸']
assert list(h['yan_zei_xing_zhuang']) == ['甲乙', '丙丁', '戊己', '庚辛', '壬癸']
assert len(h['动觉_p39']) == 8 and len(h['动觉_p40']) == 10 and list(h['四季振动_p41']) == list('春夏秋冬')
assert [r['日'] for r in h['十二支得病']] == list(Z)
assert list(b['圣心日_宜宴会'])[:12] == MON and list(b['忌请客往来日']) == MON
assert len(b['会客大吉']) == 15 and len(b['益筭之辰_p45']) == 9
n = 30*2 + 15 + 40 + 12*3 + 18*2 + 17*2 + 5 + 5 + 8*2 + 10*2 + 4 + 12*6 + 12 + 12 + 15 + 9*2
print(f'格数齐：p33–p47 共 {n} 格（羽毛兆 30、旦夕鸟 15、鸦鸣 40、日支／建除／五色怪各 12、见怪 18、火灾 17、'
      '十干部位 5、验贼 5、动觉 8＋10、四季振动 4、十二支得病 12×6、圣心 12、忌请客 12、会客大吉 15、益筭 9）')

# 2 干支合法
gz_lists = [v for v in b['建延生醮吉日'].values() if isinstance(v, list)] + [b['会客大吉'], b['会客主破家'],
            [x for x in b['忌会客'] if len(x) == 2 and x[0] in G]]
for L in gz_lists:
    for g in L: assert g in JZ, g
for k in ('zhi_ri_jian_guai', 'shi_wuse_guai'): assert all(c in Z for c in t[k])
for r in h['十二支得病']:
    assert r['日'] in Z and r['时'] in Z
    assert r['忌'] is None or r['忌'][0] in Z + G, r  # 未日书未写忌日
for v in list(b['圣心日_宜宴会'].values())[:12] + list(b['忌请客往来日'].values()): assert v in Z, v
for d, _ in b['益筭之辰_p45']:
    m = re.fullmatch(r'(每月|[二五八]月|十月)(初[一二三四五六七八九十]|十[一二三四五六七八九]?|二十[一二三四五六七八九]?|三十)日', d); assert m, d
print('干支／地支／月份／日期全部合法')

# 3 建延生醮：45 个列名＋15 个书未言＝六十甲子各一次
jy = b['建延生醮吉日']
named = [g for k, v in jy.items() if isinstance(v, list) and k != '书未言' for g in v]
assert len(named) == 45 and len(jy['书未言']) == 15
allg = named + jy['书未言']; assert sorted(allg, key=JZ.index) == JZ
print('建延生醮吉日：列名 45＋未言 15＝六十甲子各一次（V3c-101 补戊子）')
tf = J('B007-p231-268.json')['monthly']['天火']['row']
assert set(tf) == set('子卯午酉') and {g[1] for g in jy['天火百事凶']} == set('申酉亥寅')
known.append('V3c-100 两说：本书「天火」是固定 4 日（丙申丁酉己亥壬寅）；B007《协纪》卷六天火按月取四仲（' + ''.join(tf) + '），不同体系')

# 4 十二支得病：不宜时＝日支后一位；男困只在子丑卯
for r in h['十二支得病']:
    assert Z.index(r['时']) == (Z.index(r['日']) + 1) % 12, r
assert h['十二支得病'][2]['病'].endswith('逆退') and h['十二支得病'][11]['忌'] == '亥'
print('十二支得病：12 日「不宜」时均＝日支后一位；寅日「逆退」、亥日忌亥（V3c-84、85）')
assert list(h['十干得病'])[:5] == ['甲乙', '丙丁', '戊己', '庚辛', '壬癸']

# 5 验贼色＝十干五行色；十干部位
col = dict(zip(['甲乙', '丙丁', '戊己', '庚辛', '壬癸'], ['苍', '赤', '黄', '白', '黑']))
for k, c in col.items(): assert c in h['yan_zei_xing_zhuang'][k], k
print('验贼形状五组颜色＝木苍火赤土黄金白水黑')

# 6 圣心：本页存字与 B007、B008 整行逐格相合
sx = [b['圣心日_宜宴会'][m] for m in MON]
b7 = J('B007-p231-268.json')['monthly']['圣心']; b8 = [e for e in J('B008-yueshen.json')['monthly'] if e.get('name') == '圣心'][0]
assert sx == b7['row'] == b8['months'], (sx, b7['row'], b8['months'])
assert (b7['book_page'], b7['page']) == (228, 250) and b8.get('juan') == 3
kept = {0: '亥', 1: '巳', 2: '子', 3: '午', 7: '申', 8: '卯', 9: '酉', 10: '辰', 11: '戌'}
assert all(sx[i] == v for i, v in kept.items())
print('圣心 12 格＝B007 卷六义例四（书页 228）＝B008 卷三 p336–338；本页存 9 格全合，五丑六未七寅据二书（V3c-92）')

# 7 忌请客往来日：正二、三四……逐对相冲
q = [b['忌请客往来日'][m] for m in MON]
assert all(chong(q[i], q[i + 1]) for i in range(0, 12, 2))
print('忌请客往来日：六对（丑未、寅申、卯酉、辰戌、巳亥、子午）各自相冲')

# 8 会客月方：凶向＝该组月三合局方，吉向与凶向相对
OPP = {'东': '西', '西': '东', '南': '北', '北': '南'}
JU = {'正五九': '南', '二六十': '东', '三七十一': '北', '四八十二': '西'}  # 寅午戌火、卯未亥木、辰申子水、巳酉丑金
for k, s in b['会客所忌方道(残)']['月'].items():
    m = re.fullmatch(r'(.)来不利，(.)来吉', s); assert m and m[1] == JU[k] and m[2] == OPP[m[1]], (k, s)
print('会客所忌月方：四组凶向＝月三合局方（正五九南…），吉向相对（V3c-97、98）')
yf = b['会客所忌方道(残)']['年']
known.append('V3c-102 无从：会客所忌年方 巳酉丑→' + yf['巳酉丑'][:3] + '、寅午戌→' + yf['寅午戌'][:2] + ' 合三合局本方；申子辰→寅、亥卯未→亥子丑 不合（似两组互换），本仓库他书无此表，照书')

# 9 会客吉忌互不冲突；彭祖酉不会客、B085 圣心宜会客、龙虎忌修斋
assert not set(b['会客大吉']) & set(b['会客主破家']) and not set(b['会客大吉']) & set(b['忌会客'])
assert '酉不会客' in (ROOT / 'docs/knowledge/zeri/B007/35-卷三十五-附录.md').read_text(encoding='utf-8')
rows = {r['名']: r for r in csv.DictReader(open(DATA / 'B085-zhiri-jixiong.tsv', encoding='utf-8'), delimiter='\t')}
assert '会客' in rows['圣心']['宜'] and '修斋' in rows['龙虎']['忌'] and rows['天火']['类'] == '直日凶神'
print('会客大吉与忌会客、主破家无重叠；彭祖「酉不会客」见 B007 卷三十五；B085 圣心宜会客、龙虎忌修斋（合本书「大忌龙虎日不可设斋」）')
known.append('B085 互核：B085《选择》（同源）只收臞仙选择部分，无见怪、鸦鸣、神光、得病、建延生醮、会客吉日诸表，无逐格可比；只能比圣心、龙虎、天火三个神名')

# 10 核定稿：编号连续、五类统计、正文与 JSON 都有结论
y = (ROOT / 'docs/sources/books/B079/yiwu-v3c.md').read_text(encoding='utf-8')
ent = re.findall(r'^\| V3c-(\d+)＊? \|[^|]*\|[^|]*\| \*\*(重读|他处|他书|两说|无从)\*\*', y, re.M)
nums = [int(a) for a, _ in ent]; assert nums == list(range(1, len(nums) + 1)), nums
cnt = {c: sum(1 for _, x in ent if x == c) for c in ('重读', '他处', '他书', '两说', '无从')}
new = len(re.findall(r'^\| V3c-\d+＊ \|', y, re.M))
md = (ROOT / 'docs/knowledge/zeri/B079-下卷-合婚通天和天倪.md').read_text(encoding='utf-8')
seg = md[md.index('### p30–p33 右叶'):md.index('## 六、')]
seg = seg.replace(seg[seg.index('### 疑字清单'):seg.index('## 四、')], '')  # 疑字清单 1–5、8 属 p27–p29，另一分叉
for w in ('照录', '待核', '据通行表补', '字小／存疑'): assert w not in seg, w
cited = set(int(x) for x in re.findall(r'V3c-(\d+)', md + json.dumps([t, h, b], ensure_ascii=False)))
for a, bb in re.findall(r'V3c-(\d+)～(\d+)', md): cited |= set(range(int(a), int(bb) + 1))
miss = sorted(set(nums) - cited); assert not miss, miss
for d in (t, h, b): assert all('→ V3c-' in s for s in d['_doubtful']), d['_meta']
print(f'核定稿 {len(nums)} 条（新发现＊ {new}）：重读已识 {cnt["重读"]}、据本书他处 {cnt["他处"]}、据他书 {cnt["他书"]}、'
      f'两说并存 {cnt["两说"]}、无从核定 {cnt["无从"]}；正文与 JSON 均已引用，p30–p47 无照录／待核，三表 _doubtful 每条有结论')

for k in known: print('  已知：' + k)
print('自检通过')
