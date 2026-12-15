"""B055《道门定制》机读数据自检（S5）。先跑 build_data.py，再跑本脚本：
  python3 -X utf8 -P -E docs/sources/scripts/B055-道门定制/check.py
检查：页码对应连续与卷叶总数、与知识库逐页覆盖表互核、覆盖表 1–162 无漏无重；T01–T68 连续与分类数；
宫分月份、三十曹、六旬玉女；天门开时推法与原注例；六十甲子神官干支合法、旬属、从官数＝先天干数＋先天支数；
司命日干支合法与「克命之干」规律；三份七十二位计数；五方干支（八威真文）与五行配干支通例；
与已收 B013《鳌头通书》同条互核（戊辰戊戌不上章及例外、天门开时）。全部通过退出码 0。"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
D = lambda n: json.load(open(os.path.join(ROOT, 'docs/sources/data', f'B055-{n}.json'), encoding='utf8'))
KB = open(os.path.join(ROOT, 'docs/knowledge/daojiao/B055-道门定制.md'), encoding='utf8').read()
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
ok = fail = 0
def check(name, cond, detail=''):
    global ok, fail
    if cond: ok += 1
    else: fail += 1; print('FAIL', name, detail)

# 1 页码对应
ym = D('yema')
pages = ym['pages']
check('yema 162 页', len(pages) == 162 and [p['pdf'] for p in pages] == list(range(1, 163)))
check('影印页连续 0393–0554', [p['yingyin'] for p in pages] == list(range(393, 555)))
seq = {}
for p in pages:
    for k in ('top', 'bottom'):
        if p[k]:
            j, y = re.match(r'(卷.|序)·叶(\d+)', p[k]).groups()
            seq.setdefault(j.replace('卷', ''), []).append(int(y))
for j, n in ym['juan_ye'].items():
    check(f'卷{j} 叶 1–{n} 连续无重', seq.get(j) == list(range(1, n + 1)), seq.get(j))
# 与知识库逐页覆盖表互核（卷·叶列）
rows = re.findall(r'^\| (\d+) \| ([^|]+) \|', KB.split('逐页：')[1].split('## 二')[0], re.M)
check('覆盖表 1–162 各一行', sorted(int(r[0]) for r in rows) == list(range(1, 163)), len(rows))
CN = {str(i): c for i, c in enumerate('〇一二三四五六七八九十', 0)}
mism = []
for pdf, jy in rows:
    p = pages[int(pdf) - 1]
    m = re.match(r'([一二三四五六七八九十])·(\d+)(?:[–／](\d+))?', jy.strip())
    if m and p['top'] and p['top'].startswith('卷'):
        if p['top'] != f'卷{m.group(1)}·叶{m.group(2)}':
            mism.append((pdf, jy, p['top']))
check('覆盖表卷·叶与版心一致', not mism, mism[:5])
# 2 日时禁忌
rs = D('rishi')['items']
check('T01–T68 连续', [r['id'] for r in rs] == [f'T{i:02d}' for i in range(1, 69)])
check('T 每条有页码', all(r['pages'] for r in rs))
# 3 宫曹玉女、天门开
zm = D('zhangmo')
months = '、'.join(g['yue'] for g in zm['gongfen_by_month'])
check('宫分覆盖正月至十二月与闰月', all(f'{m}月' in months for m in ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '闰']) and len(zm['gongfen_by_month']) == 9)
check('曹局三十日', [c['ri'] for c in zm['caoju_by_day']] == list(range(1, 31)))
check('玉女六旬', [y['xun'] for y in zm['yunu_by_xun']] == ['甲子', '甲戌', '甲申', '甲辰', '甲午', '甲寅'])
tm = {r['rizhi']: r['kai'] for r in zm['tianmen_kai']['by_rizhi']}
check('天门开：每日 6 个时辰', all(len(v) == 6 for v in tm.values()))
check('天门开：原注例 阳日酉亥、阴日子戌', all(h in tm['子'] for h in '酉亥') and all(h in tm['丑'] for h in '子戌'))
# 4 六十甲子神官、司命日
lj = D('liujia')
sg = lj['shenguan']
check('神官 60 位，干支合法不重', sorted(s['ganzhi'] for s in sg) == sorted(JIAZI))
check('神官旬属', all(JIAZI[JIAZI.index(s['ganzhi']) // 10 * 10] + '旬' == s['xun'] for s in sg))
XG = dict(zip('甲乙丙丁戊己庚辛壬癸', [9, 8, 7, 6, 5, 9, 8, 7, 6, 5]))
XZ = dict(zip('子丑寅卯辰巳午未申酉戌亥', [9, 8, 7, 6, 5, 4, 9, 8, 7, 6, 5, 4]))
bad = [s for s in sg if s['congguan'] != XG[s['ganzhi'][0]] + XZ[s['ganzhi'][1]]]
check('从官数＝先天干数＋先天支数，只 6 格不合（Y31）', sorted(s['ganzhi'] for s in bad) == sorted(['乙亥', '戊寅', '己丑', '乙巳', '庚戌', '壬戌']), bad)
WX = {'甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水'}
KE = {'木': '金', '火': '水', '土': '木', '金': '火', '水': '土'}  # 克我者
sm = lj['siming_by_nayin']
check('司命日 10 个干支合法', all(g in JIAZI for v in sm.values() for g in v))
off = [(k, g) for k, v in sm.items() for g in v if WX[g[0]] != KE[k]]
check('司命日：除水命乙未（Y13）外，两日天干皆克命', off == [('水', '乙未')], off)
# 5 七十二位
sw = D('shenwei')
check('安宅七十二位', len(sw['anzhai72']) == 72 and len(set(sw['anzhai72'])) == 72)
check('安坟七十二分（34＋17＋21）', [len(sw['anfen72'][k]) for k in ('zhengwei', 'neicong17', 'waicong21')] == [34, 17, 21])
check('地府七十二司', len(sw['difu72si']) == 72 and len(set(sw['difu72si'])) == 72)
# 6 卷表：八威五方干支与五行配干支通例
jb = D('juanbiao')['tables']
bw = [t for t in jb if t['section'].startswith('八威真文')][0]['rows']
WANT = {'东': '甲乙·寅卯', '南': '丙丁·巳午', '西': '庚辛·申酉', '北': '壬癸·亥子', '中央': '戊己·辰戌丑未'}
check('八威五方干支合五行通例', all(WANT[r[0]] in r[2] for r in bw), bw)
check('八牓 8、十牓 10、四门 4', [len([t for t in jb if t['section'].startswith(s)][0]['rows']) for s in ('八牓', '十牓', '四门牓')] == [8, 10, 4])
# 7 与已收他书互核：B013《鳌头通书》引玄都律、道门定制
b13 = open(os.path.join(ROOT, 'docs/knowledge/zeri/B013/part3-营造居家.md'), encoding='utf8').read()
check('B013 同引：戊辰戊戌不上章，遇三元三会八节本命不忌', '上章忌戊辰、戊戌' in b13 and '遇三元、三会、八节、本命日则不忌' in b13)
check('B013 同引：阳日阴时、阴日阳时天门开', '阳日阴时、阴日阳时天门开' in b13)
# 8 疑误无空白结论
yw = D('yiwu')['items']
VERD = {'已读清', '据本书他处改作', '据他书改作', '两说并存', '无从核定', '首轮误录已改', '非疑误'}
check('疑误结论全在规定用语内', all(y['verdict'] in VERD for y in yw), [y['id'] for y in yw if y['verdict'] not in VERD])
check('疑误无「照录」「待核」「待人工」', not any(re.search('照录|待核|待人工', y['verdict'] + y['basis']) for y in yw))
print(f'B055 自检：通过 {ok} 项，失败 {fail} 项')
sys.exit(1 if fail else 0)
