"""B079 上卷（1.pdf）机读表自检（S5）：suizhan 岁占、yueling 月占节气月令、fenye 分野躔次。
python -X utf8 check_v1.py  → 打印各项结果，断言失败即退出非零。
互核对象：《素问·六元正纪大论》五运六气推法；《礼记·月令》通行本十八项；通行七十二候（《逸周书·时训》）；
《晋书·天文志上》州郡躔次（陈卓，通行本）。这几部是通行典籍，不在台账，只作推法与互核用。
AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import json, pathlib, re, sys
sys.stdout.reconfigure(encoding='utf-8')
D = pathlib.Path(__file__).resolve().parents[2] / 'data'
load = lambda n: json.loads((D / f'B079-{n}.json').read_text(encoding='utf-8'))
G, Z = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
GZ = [G[i % 10] + Z[i % 12] for i in range(60)]
ok = True
def report(name, cond, detail=''):
    global ok
    ok &= bool(cond); print(('✓ ' if cond else '✗ ') + name + (('：' + detail) if detail else ''))

# ---------- 1 岁占 ----------
s = load('suizhan'); Y = s['years']
report('岁占 60 年、干支合法且按六十甲子排', [y['gz'] for y in Y] == GZ)
WY = dict(zip('甲乙丙丁戊己庚辛壬癸', '土金水木火土金水木火'))
LQ = dict(zip(Z, ['君火', '湿土', '相火', '燥金', '寒水', '风木'] * 2))
wbad = [y['gz'] for y in Y if y['wuyun_book'] != WY[y['gz'][0]]]
lbad = [y['gz'] for y in Y if y['liuqi_book'] != LQ[y['gz'][1]]]
report('五运按年干推（书刻不合者）', wbad == ['乙亥', '戊申', '己酉'], '、'.join(wbad))
report('六气按年支推（书刻不合者）', lbad == ['乙亥'], '、'.join(lbad))
hed = {y['gz']: y.get('wuyun_hedin', '')[:1] for y in Y if 'wuyun_hedin' in y}
report('三处误刻已核定且与推法一致', hed == {g: WY[g[0]] for g in wbad}, str(hed))
report('std 对照列与推法一致', all(y['wuyun_std'] == WY[y['gz'][0]] and y['liuqi_std'].endswith(LQ[y['gz'][1]]) for y in Y))
report('_doubtful 每条已有结论', all(isinstance(x, dict) and x.get('结论') for x in s['_doubtful']), f"{len(s['_doubtful'])} 条")

# ---------- 2 月占 节气 月令 ----------
y = load('yueling'); M = [m for m in y['months'] if m.get('jieqi')]
JQ = [j for m in M for j in m['jieqi']]
NAMES = '立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降'.split()
report('节气 18 个、次序正月立春至九月霜降', [j['name'] for j in JQ] == NAMES)
report('每气三候，共 54 候', all(len(j['hou']) == 3 for j in JQ), str(sum(len(j['hou']) for j in JQ)))
HOU = {'立春': '东风解冻 蛰虫始振 鱼上冰|鱼陟负冰', '雨水': '獭祭鱼 候雁北|鸿雁来 草木萌动', '惊蛰': '桃始华 仓庚鸣 鹰化为鸠',
       '春分': '玄鸟至 雷乃发声 始电', '清明': '桐始华 田鼠化为鴽 虹始见', '谷雨': '萍始生 鸣鸠拂其羽 戴胜降于桑',
       '立夏': '蝼蝈鸣 蚯蚓出 王瓜生', '小满': '苦菜秀 靡草死 麦秋至', '芒种': '螳螂生 䴗始鸣 反舌无声',
       '夏至': '鹿角解 蜩始鸣 半夏生', '小暑': '温风至 蟋蟀居壁 鹰始挚|鹰乃学习', '大暑': '腐草为萤|腐草化为萤 土润溽暑 大雨时行',
       '立秋': '凉风至 白露降 寒蝉鸣', '处暑': '鹰乃祭鸟 天地始肃 禾乃登', '白露': '鸿雁来 玄鸟归 群鸟养羞',
       '秋分': '雷始收声|雷乃收声 蛰虫坯户 水始涸', '寒露': '鸿雁来宾 雀入大水为蛤 菊有黄华', '霜降': '豺乃祭兽 草木黄落 蛰虫咸俯'}
hd = [f"{j['name']}{i+1}「{h}」" for j in JQ for i, (h, std) in enumerate(zip(j['hou'], HOU[j['name']].split()))
      if not any(h.startswith(a) for a in std.split('|'))]
report('七十二候与通行本互核（书异文）', len(hd) <= 1, '、'.join(hd) or '全同')
ZY = {j['name']: (j['zhou'], j['ye']) for j in JQ if j.get('zhou')}
report('昼夜刻相加 100（芒种书未载）', all(a + b == 100 for a, b in ZY.values()) and '芒种' not in ZY, f'{len(ZY)} 气')
report('二分昼夜各 50 刻', ZY['春分'] == ZY['秋分'] == (50, 50))
report('昼刻立春→夏至单增、夏至→霜降单减', all(ZY[a][0] <= ZY[b][0] for a, b in zip(NAMES[:9], NAMES[1:10]) if a in ZY and b in ZY)
       and all(ZY[a][0] >= ZY[b][0] for a, b in zip(NAMES[9:], NAMES[10:]) if a in ZY and b in ZY))
CN = {c: i for i, c in enumerate('〇一二三四五六七八九')}
def num(t):  # 汉字数 → 数值（度），只取核定值
    t = t.split('作')[-1] if '核定' in t and '作' in t else t
    t = re.sub(r'[（(].*', '', t).replace('度', '').replace('半', '.5')
    v = 0; cur = 0; half = t.endswith('.5'); t = t.rstrip('.5')
    for ch in t:
        if ch in CN: cur = CN[ch]
        elif ch == '十': v += (cur or 1) * 10; cur = 0
        elif ch == '百': v += (cur or 1) * 100; cur = 0
    return v + cur + (0.5 if half else 0)
def ying(t):  # 表影 → 寸
    t = t.split('作')[-1] if '核定' in t and '作' in t else t
    t = re.sub(r'[（(].*', '', t).replace('□', '')
    u = {'丈': 100, '尺': 10, '寸': 1, '分': 0.1}; v = 0; cur = 0
    for ch in t:
        if ch in CN: cur = CN[ch]
        elif ch in u: v += cur * u[ch]; cur = 0
    return round(v, 1)
QJ = {j['name']: num(j['qu_ji']) for j in JQ}; YG = {j['name']: ying(j['biao_ying']) for j in JQ}
print('  去极（核定后）', QJ); print('  表影寸（核定后）', YG)
spring = NAMES[:9]; autumn = NAMES[-1:8:-1]  # 霜降…小暑 与 雨水…芒种 对称（立春对立冬缺）
pairs = list(zip(NAMES[1:9], NAMES[:9:-1]))  # (雨水,霜降)…(芒种,小暑)
dy = {a + '/' + b: round(YG[b] - YG[a], 1) for a, b in pairs}
report('表影春秋对称节气相等（核定后）', all(abs(v) < 0.15 for v in dy.values()), str(dy))
seq = [YG[n] for n in NAMES[:10]]
steps = [round(a - b, 1) for a, b in zip(seq, seq[1:])]
report('表影立春至夏至逐气减约九寸九分（核定后）', all(9.4 <= d <= 10.1 for d in steps), str(steps))
dq = {a + '/' + b: QJ[b] - QJ[a] for a, b in pairs}
report('去极春秋对称差 0–1.5 度（大暑两说除外）', all(0 <= v <= 1.5 for k, v in dq.items() if k != '小满/大暑'), str(dq))
report('去极夏至最小、立春最大（核定后）', min(QJ, key=QJ.get) in ('芒种', '夏至', '小暑') and max(QJ, key=QJ.get) == '立春')
LIJI = {'正月': '营室 参 尾 甲乙 句芒 鳞 角 太蔟 八 酸 膻 户 脾 青阳左个 麦与羊', '二月': '奎 弧 建星 甲乙 句芒 鳞 角 夹钟 八 酸 膻 户 脾 青阳太庙 麦与羊',
        '三月': '胃 七星 牵牛 甲乙 句芒 鳞 角 姑洗 八 酸 膻 户 脾 青阳右个 麦与羊', '四月': '毕 翼 婺女 丙丁 祝融 羽 徵 中吕 七 苦 焦 灶 肺 明堂左个 菽与鸡',
        '五月': '东井 亢 危 丙丁 祝融 羽 徵 蕤宾 七 苦 焦 灶 肺 明堂太庙 菽与鸡', '六月': '柳 火 奎 丙丁 祝融 羽 徵 林钟 七 苦 焦 灶 肺 明堂右个 菽与鸡',
        '七月': '翼 建星 毕 庚辛 蓐收 毛 商 夷则 九 辛 腥 门 肝 总章左个 麻与犬', '八月': '角 牵牛 觜觿 庚辛 蓐收 毛 商 南吕 九 辛 腥 门 肝 总章太庙 麻与犬',
        '九月': '房 虚 柳 庚辛 蓐收 毛 商 无射 九 辛 腥 门 肝 总章右个 麻与犬'}
KEYS = 'ri_zai hun_zhong dan_zhong ri shen chong yin lv shu wei chou si ji_xian tianzi_ju shi'.split()
lj = [f"{m['month']}{k}" for m in M for k, e in zip(KEYS, LIJI[m['month']].split()) if not str(m['yueling'][k]).startswith(e)]
report('月令十五项与《礼记·月令》通行本逐项互核', not lj, '、'.join(lj) or '9 个月 135 项全同')
TD = dict(zip(['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月'], '南 西南 北 西 西北 东 北 东北 南'.split()))
report('天道方向与通行天道一致', all(y['tiandao'][k] == v for k, v in TD.items()))
report('_doubtful 每条已有结论', all(isinstance(x, dict) and x.get('结论') for x in y['_doubtful']), f"{len(y['_doubtful'])} 条")

# ---------- 3 分野 ----------
f = load('fenye'); GR = f['groups']
SU = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
report('分野 12 组、郡国 87 条', len(GR) == 12 and sum(len(g['items']) for g in GR) == 87, str(sum(len(g['items']) for g in GR)))
short = lambda r: {'营室': '室', '东壁': '壁', '东井': '井', '舆鬼': '鬼', '七星': '星', '牵牛': '牛', '须女': '女'}.get(r, r)
bad = [it['jun'] for g in GR for it in g['items'] if short(it['ru']) not in SU]
report('所入宿皆二十八宿之一', not bad, str(bad))
gx = [it['jun'] for g in GR for it in g['items'] if short(it['ru']) not in ''.join(short(x) for x in re.findall('营室|东壁|东井|舆鬼|七星|牵牛|须女|.', g['xiu']))]
report('所入宿属本组宿段', not gx, str(gx))
JIN = {'东郡': ('角', 1), '东平、任城、山阴': ('角', 6), '泰山': ('角', 12), '济北、陈留': ('亢', 5), '济阴': ('氐', 2), '郯东': ('氐', 7),
       '颍州': ('房', 1), '汝南': ('房', 2), '沛郡': ('房', 4), '梁国': ('房', 5), '淮阳': ('心', 1), '鲁国': ('心', 3), '楚国': ('房', 4),
       '凉州': ('箕', 10), '上谷': ('尾', 1), '渔阳': ('尾', 3), '右北平': ('尾', 7), '西河': ('尾', 10), '涿郡': ('尾', 16), '渤海': ('箕', 1),
       '乐浪': ('箕', 3), '玄菟': ('箕', 6), '广阳': ('箕', 9), '九江': ('斗', 1), '庐江': ('斗', 6), '豫章': ('斗', 10), '丹阳': ('斗', 16),
       '会稽': ('牛', 1), '临淮': ('牛', 4), '广陵': ('牛', 8), '泗水': ('女', 1), '六安': ('女', 6), '齐国': ('虚', 6), '北海': ('虚', 9),
       '济南': ('危', 1), '乐安': ('危', 4), '东莱': ('危', 9), '平原': ('危', 11), '菑川': ('危', 14), '安定': ('营室', 1), '天水': ('营室', 8),
       '陇西': ('营室', 4), '酒泉': ('营室', 11), '张掖': ('营室', 12), '武都': ('东壁', 1), '金城': ('东壁', 4), '武威': ('东壁', 6),
       '敦煌': ('东壁', 8), '东海': ('奎', 1), '琅琊': ('奎', 6), '高密': ('娄', 1), '城阳': ('娄', 9), '胶东': ('胃', 1), '魏郡': ('昴', 1),
       '巨鹿': ('昴', 3), '常山': ('昴', 5), '广平': ('昴', 7), '中山': ('昴', 1), '清河': ('昴', 9), '信都': ('毕', 3), '安平': ('毕', 4),
       '赵郡': ('毕', 8), '河间': ('毕', 10), '真定': ('毕', 13), '广汉': ('觜', 1), '越巂': ('觜', 3), '蜀郡': ('参', 1), '犍为': ('参', 3),
       '牂牁': ('参', 5), '益州': ('参', 7), '巴郡': ('参', 8), '汉中': ('参', 9), '云中': ('东井', 1), '定襄': ('东井', 8), '雁门': ('东井', 16),
       '代郡': ('东井', 28), '太原': ('东井', 29), '上党': ('舆鬼', 2), '弘农': ('柳', 1), '河南': ('七星', 3), '河东': ('张', 1), '河内': ('张', 9),
       '南阳': ('翼', 6), '南郡': ('翼', 10), '江夏': ('翼', 12), '零陵': ('轸', 11), '桂阳': ('轸', 6), '武陵': ('轸', 10), '长沙': ('轸', 16)}
book = {}
for g in GR:
    for it in g['items']:
        k = next((k for k in JIN if it['jun'].startswith(k) or k.startswith(it['jun'][:2])), None)
        book[k or it['jun']] = (it['ru'], it['du'])
diff = [f'{k}（书{book[k][0]}{book[k][1]}／晋志{v[0]}{v[1]}）' for k, v in JIN.items() if k in book and book[k] != v]
miss = [k for k in JIN if k not in book]; extra = [k for k in book if k not in JIN]
print('  与《晋书·天文志》州郡躔次不同：', '、'.join(diff) or '无'); print('  书无：', miss, '晋志无：', extra)
report('与晋志互核：度数不同只有已核定的 4 处，书缺高密、城阳', sorted(diff) == sorted(['济阴（书氐1／晋志氐2）', '淮阳（书心4／晋志心1）', '中山（书昴8／晋志昴1）', '长沙（书轸12／晋志轸16）']) and miss == ['高密', '城阳'] and not extra)
report('_doubtful 每条已有结论', all(isinstance(x, dict) and x.get('结论') for x in f['_doubtful']), f"{len(f['_doubtful'])} 条")
# ---------- 4 占候小表（v1_tables.py 由整理稿转写） ----------
zh = load('v1-zhanhou')
report('占候小表 11 张、126 行', len(zh) - 1 == 11 and sum(len(v['rows']) for k, v in zh.items() if k != '_meta') == 126)
for k, first, last, n in (('以日管日·各管三日', '戊午', '乙亥', 18), ('以日管日·各管五日', '壬午', '辛亥', 30)):
    seq = [g for r in zh[k]['rows'] for g in re.findall('|'.join(GZ), r[1])]
    idx = [GZ.index(g) for g in seq]
    report(f'{k}：所管日干支合法、逐日相接（{first}至{last} {n} 日）', len(seq) == n and seq[0] == first and seq[-1] == last
           and all((b - a) % 60 == 1 for a, b in zip(idx, idx[1:])))
occ = [GZ.index(re.match('|'.join(GZ), r[0]).group()) for k in ('以日管日·各管三日', '以日管日·各管五日') for r in zh[k]['rows']]
report('占日依次为壬子至丁巳、丙子至辛巳', [GZ[i] for i in occ] == ['壬子', '癸丑', '甲寅', '乙卯', '丙辰', '丁巳', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳'])
print('\n自检' + ('通过' if ok else '未通过')); sys.exit(0 if ok else 1)
