"""B026《淮南子·天文训》机读表自检。
用法：python -X utf8 -P -E B026-check.py [docx 路径]
  1 格数；2 逐格对原文（给了 docx 才做：每个 src 在所注段内、每格在 src 或本段内）；3 推法比对（宿度合计、三分损益、
  节气间隔、历数、岁星镇星行度、五子七十二日、太阴三终、测量例题）；4 干支合法；
  5 与已收他书互核：B031《开元占经》卷二十三引淮南、B013 律吕、B029《周髀》、B007《协纪》宝义制专伐与岁德；
  6 规则候选影响天数（2025–2028，按日干支推，立春换年）。
不改任何文件，只打印结果；任一硬性检查不过则退出码 1。AI 录入整理；创始人 2026-12-06 授权默认审定。"""
import datetime, json, os, re, sys
from fractions import Fraction as F

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
DATA = os.path.join(ROOT, 'docs', 'sources', 'data')
DOCX = sys.argv[1] if len(sys.argv) > 1 else '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/淮南子·天文训.docx'  # 创始人 Mac；Windows 原为 C:\\Users\\wtmas\\Desktop\\Huangli\\Recorded\\
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
FAIL = []


def ok(cond, msg):
    print(('  ✓ ' if cond else '  ✗ ') + msg)
    if not cond:
        FAIL.append(msg)


def note(msg):
    print('  · ' + msg)


def load(n):
    return json.load(open(os.path.join(DATA, f'B026-{n}.json'), encoding='utf-8'))


xiu, sui, lv, fx, wx, ls = (load(n) for n in ['xiu', 'suiming', 'lvli', 'fengxing', 'wuxing', 'lishu'])
NUM = dict(zip('〇一二三四五六七八九', range(10)))


def cn(s):
    """十二、二十六、一百一十二、十一四分一 → 数。"""
    m = re.fullmatch(r'(.+?)四分一', s)
    if m:
        return cn(m.group(1)) + F(1, 4)
    v, cur = 0, 0
    for ch in s:
        if ch in NUM:
            cur = NUM[ch]
        elif ch == '十':
            v += (cur or 1) * 10; cur = 0
        elif ch == '百':
            v += (cur or 1) * 100; cur = 0
    return v + cur


norm = lambda s: s.replace('嶲', '雟').replace('虛', '虚')

print('一、格数')
ok(len(xiu['jiuye']) == 9, '九野 9 行')
ok(len(xiu['xiudu']['rows']) == 28, '二十八宿度 28 行')
ok(len(xiu['fenye']) == 13, '星部地名 13 组')
ok(len(xiu['xingjian']['rows']) == 12, '星建 12 月')
ok(len(sui['sui']) == 12 and sum(1 for r in sui['sui'] if r['岁阳']) == 10, '岁阴 12、岁阳 10')
ok(len(sui['jianchu']['rows']) == 12, '太阴建除 12 辰')
ok(len(lv['lvshu']['rows']) == 12 and len(lv['doujian']['rows']) == 12, '十二律数 12、斗建律 12')
ok(len(lv['jieqi']['rows']) == 24, '二十四节气 24')
ok(len(fx['bafeng']['rows']) == 8, '八风 8')
ok(len(wx['wufang']['rows']) == 5 and len(wx['shengzhuang']) == 5, '五方 5、生壮死 5')
ok(len(wx['gan_fenye']['rows']) == 10 and len(wx['zhi_fenye']['rows']) == 12, '干分野 10、支分野 12')
ok(len(ls['wuzi']['rows']) == 5 and len(ls['wuzi_gan']['rows']) == 20, '五子 5、五子相干 20（5×4）')
ok(len(ls['shi15']['rows']) == 15, '日行十五时 15')

print('二、逐格对原文')
PARAS = None
if os.path.exists(DOCX):
    sys.path.insert(0, HERE)
    import importlib.util
    spec = importlib.util.spec_from_file_location('ext', os.path.join(HERE, 'B026-extract.py'))
    ext = importlib.util.module_from_spec(spec); spec.loader.exec_module(ext)
    PARAS = ext.paras(DOCX)
    ok(len(PARAS) == 95 and not PARAS[94].strip() and all(p.strip() for p in PARAS[:94]), f'docx 95 段（¶1–¶94 有字、¶95 空）')
    # 不逐格对的：整理者给的序号、换算、类别、按语；由原文推出的月序（¶25 只写正月、十二月）、刚柔（¶51 只写甲乙丙丁癸）；宿的规范名（原文宿名另列）
    SKIP = {'p', 'an', '序', '值', '数', '换算', '题', '距前日', '距冬至', '度', '尺', '推法', '例', '年景p', '年景src', '向', '关系', '用', '项', '星', '原文', '季', '宜', '类', '刚', '柔'}

    def prange(p):
        if isinstance(p, int):
            return [p]
        a, b = re.split(r'[–-]', p)
        return list(range(int(a), int(b) + 1))

    n_src = n_cell = 0
    bad = []

    def walk(o, p=None):
        global n_src, n_cell
        if isinstance(o, dict):
            p = o.get('p', p)
            texts = ''.join(PARAS[i - 1] for i in prange(p)) if p is not None else ''.join(PARAS)
            srcs = [v for k, v in o.items() if k.startswith('src') or k in ('年景src', '政事src', '辰训src', '律训src')]
            srcs = [x for v in srcs for x in (v if isinstance(v, list) else [v]) if isinstance(x, str)]
            for s in srcs:
                n_src += 1
                if s not in texts:
                    tp = o.get('年景p')
                    if not (tp and s in PARAS[tp - 1]):
                        bad.append(f'src 不在 ¶{p}：{s}')
            if srcs:
                pool = ''.join(srcs) + texts + (PARAS[o['年景p'] - 1] if o.get('年景p') else '')
                for k, v in o.items():
                    if k in SKIP or k.startswith('src') or k.endswith('src') or (k == '宿' and '原文宿名' in o) or (k == '月' and '辰训src' in o):
                        continue
                    for x in (v if isinstance(v, list) else [v]):
                        if isinstance(x, str) and 0 < len(x) <= 8 and re.fullmatch(r'[\u3400-\u9fff\U00020000-\U0002ffff、]+', x):
                            n_cell += 1
                            if x not in pool:
                                bad.append(f'格「{x}」({k}) 不在 ¶{p} 原文')
            for k, v in o.items():
                if isinstance(v, (dict, list)):
                    walk(v, p)
        elif isinstance(o, list):
            for v in o:
                walk(v, p)

    for d in (xiu, sui, lv, fx, wx, ls):
        walk({k: v for k, v in d.items() if not k.startswith('_')})
    for b in bad:
        print('    ', b)
    ok(not bad, f'原文片段 {n_src} 处、文字格 {n_cell} 格逐一在所注段内')
    # 宿度、律数的数字格：原文度／原文数 必在原段且数值换算一致
    ok(all((r['原文宿名'] + r['原文度']) in PARAS[61] or r['原文宿名'] == '張、翼各' for r in xiu['xiudu']['rows']), '宿度 28 格原文在 ¶62')
    ok(all(cn(r['原文度']) == F(r['度']).limit_denominator(4) for r in xiu['xiudu']['rows']), '宿度原文数字＝度值')
    ok(all(cn(r['原文数']) == r['数'] for r in lv['lvshu']['rows']), '律数原文数字＝数值')
    ok(all(cn(r['民食'][:-1]) in range(1, 8) and r['民食'][-1] in '升斗' for r in sui['sui']), '民食格式（一至七、升／斗）')
    # 斗建律：¶25「律受X」次序
    ok([r['律'] for r in lv['doujian']['rows']] == re.findall(r'律受(..)', PARAS[24]), '¶25「律受」十二律次序')
    ok([r['音比'] for r in lv['jieqi']['rows']] == re.findall(r'音比(..)', PARAS[14]), '¶15「音比」二十四次序')
    ok([r['风'] for r in fx['bafeng']['rows']] == re.findall(r'(?:^|。)([^。，]{1,3}風)至則', PARAS[9]), '¶10 八风次序')
else:
    note(f'未找到 docx（{DOCX}），跳过逐格对原文；格数与推法照常检查')

print('三、推法比对')
du = {norm(r['宿']): F(r['度']).limit_denominator(4) for r in xiu['xiudu']['rows']}
s = sum(du.values())
ok(s == F(1449, 4), f'宿度原文合计 {float(s)} 度（362¼）')
ok(s - 30 + 33 == F(1461, 4), '东井作 33 则合 365¼（＝¶13 周天）——支持「三十」脱「三」')
y = [norm(x) for r in xiu['jiuye'] for x in r['宿']]
ok(len(y) == 28 and set(y) == set(du), '九野 28 宿不重不漏')
fy = [norm(x).replace('七星', '七星') for r in xiu['fenye'] for x in r['宿']]
ok(sorted(fy) == sorted(norm(x) for x in du), '星部地名 28 宿不重不漏')
groups = [r['岁星舍'] for r in sui['sui']]
flat = [norm(x) for g in groups for x in g]
order = [norm(r['宿']) for r in xiu['xiudu']['rows']]
start = order.index('斗')
ok(flat == order[start:] + order[:start], '岁星十二岁所舍依宿序连续一周（斗、牛……尾、箕）')
ok(all((len(g) == 3) == (r['太阴'] in '子午卯酉') for g, r in zip(groups, sui['sui'])), '太阴在四仲之岁岁星舍三宿、四钩之岁二宿（合 ¶9）')
ok(all([norm(x) for x in sui['sui'][i]['对']] == [norm(x) for x in groups[(i + 6) % 12]] for i in range(12)), '对冲＝相隔六组')
MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
ok(all(MON.index(sui['sui'][i]['晨出']) == (10 + i) % 12 for i in range(12)), '晨出月从十一月起逐岁进一月')
ok([r['太阴'] for r in sui['sui']] == list('寅卯辰巳午未申酉戌亥子丑'), '太阴寅起顺行')
# 太阴建除：建＝太阴所在辰，顺排
JC = '建除滿平定執破危成收開閉'
ok(all(r['建除'] == JC[(ZHI.index(r['辰']) - 2) % 12] for r in sui['jianchu']['rows']), '太阴建除（太阴在寅）＝寅起建顺排')
# 随神
li = {r['神'].replace('烏', '鳥').replace('勾', '鉤'): r['在'] for r in sui['suishen']['li29']['rows']}
for r in sui['suishen']['fa50']['rows']:
    k, d, n = r['神'], r['向'], r['数']
    incl = ZHI[(2 + (n - 1) * (1 if d == '前' else -1)) % 12]   # 含本位计
    excl = ZHI[(2 + n * (1 if d == '前' else -1)) % 12]
    hit = li.get(k)
    note(f'{k}：¶50「{d}{n}」含本位＝{incl}、不含＝{excl}；¶29 例＝{hit}' + ('' if hit in (incl, excl) else '（不合）'))
ok(li['玄武'] == ZHI[(2 - 4) % 12], '玄武 ¶29 在戌＝后五（含本位），与 ¶50「前五」不合，据 ¶29 改读（Y-11）')
# 三分损益
seq = [r['律'] for r in lv['lvshu']['rows']]
ok(all(lv['lvshu']['rows'][i]['下一律'] == seq[i + 1] for i in range(11)), '相生次序首尾相接（黄钟→……→仲吕）')
exact, x = [], F(81)
for r in lv['lvshu']['rows']:
    exact.append(x)
    if r['生'] == '下生':
        x = x * F(2, 3)
    elif r['生'] == '上生':
        x = x * F(4, 3)
book = [r['数'] for r in lv['lvshu']['rows']]
for r, e in zip(lv['lvshu']['rows'], exact):
    note(f'{r["律"]}：原书 {r["数"]}，精确 {e}（≈{float(e):.3f}）')
ok(book[:6] == [int(e) for e in exact[:6]], '黄钟至应钟六律与精确值取整数部分合（应钟 42⅔→42）')
chain, x = [], F(57)
for r in lv['lvshu']['rows'][6:]:
    chain.append(round(x))
    x = x * (F(2, 3) if r['生'] == '下生' else F(4, 3))
ok(book[6:] == chain, f'蕤宾 57（56⁸⁄₉ 进位）起按整数续推 {chain} 与原书全合')
ok(lv['lvshu']['黄钟大数']['值'] == 3 ** 11, '黄钟大数 177147＝3¹¹')
ok(sum(1 for r in lv['lvshu']['rows'] if r['生'] == '上生') == 6, '上生 6 次（含蕤宾上生大吕）')
# 节气
d = [r['距前日'] for r in lv['jieqi']['rows']]
ok(sum(d[1:]) + 15 == 365 and d.count(16) == 5, '节气间隔：「加十五日」19 处＋四十六日 5 处（冬至→立春、春分→立夏、立夏→夏至、夏至→立秋、秋分→立冬）＋大雪→冬至 15＝365 日')
ok(F(91) + F(5, 16) == F(1461, 16) and 4 * (F(91) + F(5, 16)) == F(1461, 4), '两维之间 91⁵⁄₁₆ ×4＝365¼')
DIR24 = ['子', '癸', '丑', '報德之維', '寅', '甲', '卯', '乙', '辰', '常羊之維', '巳', '丙', '午', '丁', '未', '背陽之維', '申', '庚', '酉', '辛', '戌', '𨂜通之維', '亥', '壬']
ok([r['斗指'] for r in lv['jieqi']['rows']] == DIR24, '斗柄二十四向顺序（十二支、八干、四维）')
yb = [r['音比'] for r in lv['jieqi']['rows']]
ok(yb[0] == yb[12] == '黃鐘' and yb[6] == yb[18] == '蕤賓', '二至皆比黄钟、二分皆比蕤宾')
ok(yb[1:13] == ['應鐘', '無射', '南呂', '夷則', '林鐘', '蕤賓', '仲呂', '姑洗', '夾鐘', '太蔟', '大呂', '黃鐘'], '冬至至夏至音比依十二律由浊而清逐一')
ok(yb[13:24] == ['大呂', '太蔟', '夾鐘', '姑洗', '仲呂', '蕤賓', '林鐘', '夷則', '南呂', '無射', '應鐘'], '夏至至冬至音比依十二律逆行回黄钟')
# 历数
ok(2 * (F(182) + F(5, 8)) == F(1461, 4), '冬至→夏至 182⅝ 度 ×2＝365¼')
ok(4 * F(1461, 4) == 1461 and (80 * F(1461, 4)) % 60 == 0, '四岁 1461 日；八十岁积日 29220 是 60 的倍数（复故日）')
mon = F(29) + F(499, 940)
ok(F(1461, 4) - 12 * mon == F(10) + F(827, 940), '岁余＝365¼－12 朔望月＝10⁸²⁷⁄₉₄₀')
ok(19 * (F(10) + F(827, 940)) == 7 * mon, '19 年岁余＝7 个朔望月（十九岁七闰）')
ok(76 * F(1461, 4) == 940 * mon, '76 岁＝940 月＝27759 日（一纪无余分）')
moon = 1 + F(1461, 4) / mon
ok(moon == F(13) + F(7, 19), f'月日行推算＝13⁷⁄₁₉＝13 28/76 度')
ok(moon != F(13) + F(26, 76), '原文「七十六分度之二十六」与推算不合（差 2/76；Y-23）')
ok(1520 % 60 == 20 and JIAZI.index('甲戌') == (JIAZI.index('甲寅') + 20) % 60 and JIAZI.index('甲午') == (JIAZI.index('甲寅') + 40) % 60 and (1520 * F(1461, 4)) % 60 == 0,
   '太阴一终＝大终 1520 年：年干支进 20（甲寅→甲戌→甲午→甲寅），日干支复原（Y-10）')
ok(F(1461, 4) / 12 == F(30) + F(7, 16), '岁星岁行 30⁷⁄₁₆ 度＝365¼÷12（日行 1/12 度，原文脱「一」）')
ok(F(1461, 4) / 28 == F(13) + F(5, 112), '镇星岁行 13⁵⁄₁₁₂ 度＝365¼÷28')
ok(3 * 4 + 2 * 8 == 28, '岁星 四仲三宿×4＋四钩二宿×8＝28')
note(f'太白一周 240＋120＋240＋35＝{240 + 120 + 240 + 35} 日（今测会合周期约 584 日；Y-26）')
gap = (JIAZI.index('丙子') - JIAZI.index('甲午')) % 60
ok(gap == 42, f'淮南元年冬至甲午→立春丙子相隔 {gap} 日，与 ¶15「四十六日」差 4 日（Y-8）')
ok(JIAZI[(-164 - 4) % 60] == '丙子' and JIAZI[(-163 - 4) % 60] == '丁丑', '前165年（天文纪年 −164）干支丙子；前164年丁丑——「元年冬」在立春前，太一在丙子与今推相合（Y-8）')
ok([JIAZI[(JIAZI.index('甲子') + 72 * k) % 60] for k in range(6)] == ['甲子', '丙子', '戊子', '庚子', '壬子', '甲子'], '五子每 72 日受制：甲→丙→戊→庚→壬→甲子（第六个是甲子，原文「庚子」不合；Y-9）')
ok(6 * 70 == 7 * 60 and F(21, 4) * 80 == 7 * 60, '岁迁六日×70＝420＝7 周；按实数 5¼ 日×80＝420（¶13 八十岁复故日；Y-25）')
ok(ZHI[(ZHI.index('子') + 3) % 12] == '卯' and ZHI[(ZHI.index('午') + 3) % 12] == '酉', '冬至子午加三日→夏至卯酉（182⅝ 日≡2⅝ 日，取 3）')
ok(8 * 45 == 360 and 5 * 9 == 45, '八风 8×45＝360；神 45 日一徙、八徙岁终')
ok(300 * 6 * 10 == 18000 and F(18000) / F(1, 2) == 36000, '一里＝300 步×6 尺×10 寸＝18000 寸；半寸当一里得 36000 里')
ok(20 * 1000 * (10 // 2) == 100000 and 10 * 1000 != 20000, '天高：影 2 尺（20 寸）×千里／寸＝2 万里无影、×5＝10 万里；若北表 1 尺则 1 万里无影，与「二万里」矛盾——北表当作 2 尺（Y-21）')
sz = {r['行']: (r['生'], r['壮'], r['死']) for r in wx['shengzhuang']}
ok(all((ZHI.index(b) - ZHI.index(a)) % 12 == 4 and (ZHI.index(c) - ZHI.index(b)) % 12 == 4 for a, b, c in sz.values()), '五行生、壮、死各隔四辰（三合）')
ok(sz['土'] == ('午', '戌', '寅'), '土生午壮戌死寅（与火同三合、起点后移四辰）')
ok(wx['gangrou']['刚'] == list(GAN[0::2]), '刚日＝阳干（甲丙戊庚壬）')

print('四、干支合法')
gz = [x for r in wx['bahe']['rows'] for x in r['日']] + [r['日'] for r in ls['wuzi']['rows']] + sui['yuanshi']['终'] + ['甲午', '丙子', '壬午']
ok(all(x in JIAZI for x in gz), f'{len(gz)} 个干支全部合法（阴阳同类）')
bh = [x for r in wx['bahe']['rows'] for x in r['日']]
ok(len(bh) == 14 and len([x for x in bh if x[0] not in '戊己']) == 8, '八合日：非戊己者 8 日（凡八合），另戊己 6 日分属韩、魏、天下')

print('五、与已收他书互核')
# B031 开元占经卷二十三引淮南（知识稿表三、表四）
b031 = os.path.join(ROOT, 'docs', 'knowledge', 'tianwen', 'B031-开元占经', '卷21-25.md')
if os.path.exists(b031):
    t = open(b031, encoding='utf-8').read()
    def simp(s):
        return s.translate(str.maketrans('攝單閼執協涒灘閹淵獻奮', '摄单阏执协涒滩阉渊献奋'))
    rows3 = {simp(m.group(1)): m.group(2) for m in re.finditer(r'^\| (\S+) \| [寅卯辰巳午未申酉戌亥子丑] \| .*?\| ([^|]*?) \|\s*$', t[t.find('#### 表三'):t.find('#### 表四')], re.M)}
    rows4 = {simp(m.group(1)): m.group(2) for m in re.finditer(r'^\| (\S+) \| .*\| ([^|]*?) \|\s*$', t[t.find('#### 表四'):t.find('### 岁星相王')], re.M)}
    diff_m, diff_s = [], []
    for r in sui['sui']:
        nm = simp(r['岁名'])
        key = next((k for k in rows3 if k.startswith(nm[:2])), None)
        if key:
            m = re.search(r'以(.{1,3}月)(?:与之)?晨出', rows3[key])
            if m and m.group(1) != r['晨出']:
                diff_m.append(f'{nm}：本书 {r["晨出"]}，B031 引 {m.group(1)}')
        key4 = next((k for k in rows4 if k.startswith(nm[:2])), None)
        if key4:
            m = re.search(r'民食(.升|.斗)', rows4[key4])
            if m and m.group(1) != r['民食']:
                diff_s.append(f'{nm}：本书 民食{r["民食"]}，B031 引 民食{m.group(1)}')
    note('B031 卷二十三引淮南 晨出月异文：' + ('；'.join(diff_m) or '无'))
    note('B031 卷二十三引淮南 民食异文：' + ('；'.join(diff_s) or '无'))
    ok(any('困敦' in x and '三升' in x for x in diff_s), 'B031 引困敦「民食三升」——本书「三斗」据他书改（Y-19）')
    ok(len(diff_m) == 3, 'B031 晨出月异文 3 处（摄提格十二月、阉茂九月、大渊献十月），本书逐岁递进自洽，从本书（Y-27）')
else:
    note('未见 B031 知识稿，跳过')
# B013 律吕
b013 = os.path.join(DATA, 'B013-v1-lvlv.json')
if os.path.exists(b013):
    L = json.load(open(b013, encoding='utf-8'))
    n13 = lambda s: s.replace('簇', '蔟')
    ws = L['xiangsheng']['wusheng']
    mine = {r['音']: next(x['数'] for x in lv['lvshu']['rows'] if x['律'] == r['律']) for r in lv['wuyin']['rows']}
    ok(ws == mine, f'五声数与 B013《鳌头》卷一律吕同（宫81 徵54 商72 羽48 角64）')
    zl = {k: n13(v) for k, v in L['zhi_lv'].items()}
    ok(all(zl[r['斗指']] == r['律'] for r in lv['doujian']['rows']), '十二辰配律与 B013 同（子黄钟……亥应钟）')
    note('相生方向：本书蕤宾「上生」大吕（数 76）；B013 作「蕤賓↓(重)大呂」（下生取倍），两说并存、所得同为大吕')
# B029 周髀
b029 = os.path.join(ROOT, 'docs', 'knowledge', 'tianwen', 'B029-周髀算经.md')
if os.path.exists(b029):
    t = open(b029, encoding='utf-8').read()
    ok('牵牛八度' in t, 'B029 周髀「故知牵牛八度」＝本书牵牛 8 度')
    ok('29 499/940' in t and '91 5/16' in t and '365¼' in t, 'B029 朔策 29⁴⁹⁹⁄₉₄₀、象限 91⁵⁄₁₆、周天 365¼ 与本书同')
    ok('1 丈 3 尺 5 寸' in t and '1.6 尺' in t, 'B029 冬至晷 1 丈 3 尺 5 寸、夏至 1 尺 6 寸；本书 1 丈 3 尺、1 尺 5 寸（表同 8 尺）——两说并存（Y-28）')
    ok('1 里＝300 步' in t, 'B029「1 里＝300 步」与本书一里 18000 寸（6 尺为步）相容')
# B007 协纪：宝义制专伐、岁德
b7 = os.path.join(DATA, 'B007-p194-230.json')
if os.path.exists(b7):
    T = next(t for t in json.load(open(b7, encoding='utf-8'))['tables'] if t.get('神煞') == '宝义制专伐日')['values']
    WX = {**{g: '木火土金水'[i // 2] for i, g in enumerate(GAN)}, **dict(zip(ZHI, '水土木木土火火土金金土水'))}
    SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}
    KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
    def zimu(g):  # 母＝干、子＝支
        m, z = WX[g[0]], WX[g[1]]
        return '專' if m == z else '保' if SHENG[m] == z else '義' if SHENG[z] == m else '制' if KE[m] == z else '困'
    mp = {'宝': '保', '义': '義', '制': '制', '伐': '困', '专': '專'}
    ok(all(zimu(g) == mp[k] for k, v in T.items() for g in v) and sum(len(v) for v in T.values()) == 60,
       '子母五名（母＝日干、子＝日支）与 B007 协纪卷五宝义制专伐 60 日逐日全合：保＝宝、困＝伐（Y-16）')
# 八合日 ↔ 协纪卷四《堪舆经》阴阳大会（大会＝阳建所近之干＋阴建〔月厌〕之支；三、四、九、十月无大会）
b7k = os.path.join(ROOT, 'docs', 'knowledge', 'zeri', 'B007', '04-卷四-义例二.md')
if os.path.exists(b7k):
    t = open(b7k, encoding='utf-8').read()
    m = re.search(r'正月大会(..)，二月(..)，五月(..)，六月(..)，七月(..)，八月(..)，十一月(..)，十二月(..)', t)
    dahui = list(m.groups()) if m else []
    JIN = dict(zip('寅卯辰巳午未申酉戌亥子丑', '甲乙乙丙丙丁庚辛辛壬壬癸'))   # 二十四向中紧邻月建的天干（辰巳戌亥两侧一干一维，取干）
    YAN = '戌酉申未午巳辰卯寅丑子亥'                          # 月厌：正戌逆行
    calc = [JIN[ZHI[(mo + 1) % 12]] + YAN[mo - 1] for mo in (1, 2, 5, 6, 7, 8, 11, 12)]
    ok(dahui == calc, f'B007 卷四《堪舆经》八大会 {dahui} 与推法（近干＋月厌支）全合')
    mine = [x for r in wx['bahe']['rows'] for x in r['日'] if x[0] not in '戊己']
    ok([x for x in mine if x not in dahui] == ['庚申'] and [x for x in dahui if x not in mine] == ['庚辰'], '本书八合 7 日同协纪八大会，唯本书「庚申」协纪作「庚辰」——据推法当作庚辰（Y-36）')
    ok(all(JIN[ZHI[(mo + 1) % 12]] + YAN[mo - 1] not in JIAZI for mo in (3, 4, 9, 10)), '三、四、九、十月近干与厌支阴阳不同类，无大会（故凡八合）')
    ok('阴建所居辰为厌日' in t, '协纪引本篇作「阴建所居辰为厌日」（本书作「太阴」）——两说并存（Y-37）')
b7n = os.path.join(DATA, 'B007-nianbiao.json')
if os.path.exists(b7n):
    Y = {y['year']: y['ji_text'].get('岁德') for y in json.load(open(b7n, encoding='utf-8'))['years']}
    de = wx['xingde50']['德']['推']
    hit = [(g, Y.get(g)) for g in Y if Y.get(g)]
    miss = [(g, v) for g, v in hit if de[g[0]] != v]
    note('B007 年表岁德与 ¶50 推法不合：' + ('；'.join(f'{g}年表作「{v}」' for g, v in miss) or '无'))
    # 癸未年表岁德「戌」：同年岁德合作「癸」（戊癸合），当作「戊」，是 B007 录本／印本形近误，不是本书问题
    ok(len(hit) == 60 and miss == [('癸未', '戌')], f'¶50「刚日自倍因、柔日徙所不胜」推十干之德＝B007 协纪年表岁德（{len(hit) - len(miss)}/60 年合；癸未年表「戌」据同年岁德合「癸」当作「戊」）')
# 现行三刑（shichen.ts XING，只读）
xing = dict(zip(ZHI, '卯戌巳子辰申午丑寅酉未亥'))
d50 = wx['xingde50']['刑']['推']
note('¶50 刑 与后世三刑（现行 shichen.ts XING）：' + '；'.join(f'{k}：本书{v}／现行{xing[k]}' for k, v in d50.items() if xing[k] != v))

print('六、规则候选影响天数（2025-01-01—2028-12-31）')
LICHUN = {2025: (2, 3), 2026: (2, 4), 2027: (2, 4), 2028: (2, 4)}
def gz_of(dt):
    return JIAZI[(dt.toordinal() + 1721425 - 11) % 60]
def year_zhi(dt):
    y = dt.year if (dt.month, dt.day) >= LICHUN[dt.year] else dt.year - 1
    return ZHI[(y - 4) % 12]
days = [datetime.date(2025, 1, 1) + datetime.timedelta(i) for i in range((datetime.date(2029, 1, 1) - datetime.date(2025, 1, 1)).days)]
ok(gz_of(datetime.date(2000, 1, 1)) == '戊午' and gz_of(datetime.date(1949, 10, 1)) == '甲子', '日干支推法校验（2000-01-01 戊午、1949-10-01 甲子）')
yan = [d for d in days if gz_of(d)[1] == year_zhi(d)]
note(f'太阴厌日（日支＝年支）：{len(yan)} 天／{len(days)} 天')
fa = [d for d in days if zimu(gz_of(d)) == '困'] if os.path.exists(b7) else []
note(f'困日（＝伐日，支克干）：{len(fa)} 天')
note('冬至日、夏至日：各 4 天——按现行引擎逐日实算并列出各事现行等级，见 B026-impact.ts')

print('七、逐段覆盖表（docs/sources/books/B026.md 第二节）')
pd = os.path.join(ROOT, 'docs', 'sources', 'books', 'B026.md')
if os.path.exists(pd):
    cov = re.findall(r'^\| ¶(\d+) \| [^|]* \| (已录|空白) \| [^|]* \| ([^|]*) \|', open(pd, encoding='utf-8').read(), re.M)
    nums = [int(n) for n, _, _ in cov]
    ok(nums == list(range(1, 96)), f'覆盖表 {len(nums)} 行，¶1–¶95 各一行、不重不漏（漏段 0）')
    ok(all((st == '空白') == (int(n) == 95) for n, st, _ in cov), '¶1–¶94 已录、¶95 空白（与 docx 一致）')
    J = {'xiu': xiu, 'suiming': sui, 'lvli': lv, 'fengxing': fx, 'wuxing': wx, 'lishu': ls}
    refs = [r.strip() for _, _, cell in cov for part in re.split(r'[；]', cell) for r in [re.sub(r'（.*?）', '', part)] if '.' in r]
    def has(ref):
        f, ks = ref.split('.', 1)
        base, *sub = ks.split('.')
        return f in J and all(k in J[f] for k in base.split('／')) and (not sub or all(x in J[f][base] for x in sub))
    bad = [r for r in refs if not has(r)]
    ok(not bad, f'覆盖表引用的机读表键 {len(refs)} 处都存在' + (f'：缺 {bad}' if bad else ''))
else:
    note('未见盘点文件，跳过')

print()
print('结果：' + ('全部通过' if not FAIL else f'{len(FAIL)} 项不过：' + '；'.join(FAIL)))
sys.exit(1 if FAIL else 0)
