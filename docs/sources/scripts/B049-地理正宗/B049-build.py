# B049《地理正宗》上冊（交付文件名「地理辨正疏.pdf」）机读表构建 + 自检（S1/S2/S4/S5/S6）。
# 运行（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B049-地理正宗/B049-build.py [书 PDF 路径]
#   给了 PDF 路径时另核 sha256、字节数、页数、无文字层、空白页（只有版心）与页码表一致。
# 输出（docs/sources/data/）：
#   B049-yema.json/.txt   153 页逐页：版心（部类、叶次）、篇章、状态（已录／空白／图／放大核字）
#   B049-lifa.json/.txt   本书可推算的表：三元九运、二十四山归卦、九星九宫、对宫取气、河洛数、四象、五星、七政配宿、
#                         诸家五行二十五条各表（作者斥为伪造／借用，照录备查）、二十四山神名
#   B049-biao.json/.txt   整理稿 docs/knowledge/fengshui/B049-地理辨正疏.md 中全部描述性表格（葬书、撼龙、疑龙、
#                         前图、归厚录、从厚录等）逐表机读，表头与各格照整理稿
# 录文：AI 看图逐格录入（pymupdf 2.4–2.6 倍渲染，小字 3–14 倍裁图）；AI 录入整理；创始人 2026-12-06 授权默认审定。
# 原印疑误：printed 记原印，value 记读定或改定之值，note 写依据（与 docs/sources/books/B049/yiwu.tsv 编号对应）。
# 自检失败即 assert 中止。
import csv, hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
KB = ROOT / 'docs/knowledge/fengshui/B049-地理辨正疏.md'
YIWU = ROOT / 'docs/sources/books/B049/yiwu.tsv'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = '蔣國編注《地理正宗》上冊（卷一至卷四），上海文明書局石印本扫描 PDF 153 页（台账 B049，交付文件名「地理辨正疏.pdf」）'
SHA = 'd25a0dbdd6a490768c3a872f7d32f475b690ca70ee78a76eb98c6c324ba1f11f'
NBYTES = 12804722
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
SHAN24 = list('壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥')  # 罗经顺时针，自北起
CN = '〇一二三四五六七八九'
checks = []


def ok(name, cond, detail=''):
    assert cond, f'自检失败：{name} {detail}'
    checks.append(name)


def cnum(n):  # 版心叶次写法：一…九、一〇…四四
    return CN[n] if n < 10 else ''.join(CN[int(c)] for c in str(n))


# ---------------------------------------------------------------- S6 疑误表
yiwu = list(csv.reader(YIWU.open(encoding='utf-8'), delimiter='\t'))[1:]
ok('S6 疑误表 159 条', len(yiwu) == 159, len(yiwu))
ok('S6 编号不重', len({r[0] for r in yiwu}) == len(yiwu))
for r in yiwu:
    ok('S6 每条 7 栏', len(r) == 7, r[0])
    ok('S6 结论类型合法', r[5] in '123456', r[0])
    ok('S6 结论非空', len(r[6].strip()) > 5, r[0])
    ok('S6 无空白结论用语', not re.search('照录|照錄|待人工|待核', r[6]), r[0])
    if r[5] == '5':
        ok('S6 无从核定须写已看过', re.search('已看|已放大|看過|看过|已對|已对|已查|放大', r[6]) is not None, r[0])
zoomed = set()
for r in yiwu:
    for a, b in re.findall(r'p(\d{3})(?:[–-]p?(\d{3}))?', r[1]):
        zoomed.update(range(int(a), int(b or a) + 1))

# ---------------------------------------------------------------- S1/S2 页码表
# (起页, 止页, 版心部类, 首叶叶次)；版心逐页看图核对（scripts/B049-地理正宗/footers.py 拼图）
BANXIN = [
    (1, 1, None, None), (2, 2, None, None),
    (3, 4, '序', 1), (5, 8, '目錄', 1),
    (9, 10, '卷一　一部小敍', 1), (11, 12, '卷一　前圖', 1), (13, 16, '集前第一', 3), (17, 24, '卷一', 1),
    (25, 36, '集前第二', 1), (37, 50, '卷二', 1),
    (51, 52, '卷三　二部小敍', 1), (53, 56, '卷三　前圖', 1), (57, 66, '集前第三', 1), (67, 110, '卷三', 1),
    (111, 112, '卷四　三部小敍', 1), (113, 120, '卷四　前圖', 1), (121, 152, '卷四', 1),
    (153, 153, None, None),
]
# (起页, 止页, 篇章)
PIAN = [
    (1, 1, '封面（地理正宗 上冊；上海文明書局印行）'), (2, 2, '扉頁（花飾）'), (3, 3, '朱紹曾序'), (4, 4, '蔣國地理正宗序'),
    (5, 8, '目錄（十二卷六部）'), (9, 10, '一部小敍（蔣國）'), (11, 11, '前圖：河圖、洛書'), (12, 12, '前圖：先天八卦、後天八卦'),
    (13, 13, '附錄地理辨正前序（蔣平階）'), (14, 14, '附錄地理辨正後序（蔣平階）'), (15, 16, '附錄天元九略序（周六松）'),
    (17, 20, '青囊經上卷化始'), (21, 22, '青囊經中卷化機'), (23, 24, '青囊經下卷化成（終）'),
    (25, 26, '河圖說'), (27, 28, '洛書說'), (29, 30, '畫卦說'), (31, 32, '先天說'), (33, 34, '後天說'), (35, 36, '重卦說'),
    (37, 50, '葬書（郭璞撰，蔣國註；卷二終）'), (51, 52, '二部小敍（蔣國）'), (53, 56, '撼龍九星圖'),
    (57, 62, '諸家五行二十五條'), (63, 66, '本部補論十二條（p066 補白版畫）'),
    (67, 97, '撼龍經（統論、垣局、九星、官鬼、變穴）'), (98, 110, '疑龍經（序、上中下卷；卷三終）'),
    (111, 112, '三部小敍（蔣國）'), (113, 113, '前圖：歸厚錄中圖·枝幹'), (114, 114, '前圖：衆枝特結、原隰、祔葬、陽基等'),
    (115, 115, '前圖：附錄郭璞水鉗圖（首欄說明）'), (116, 120, '前圖：星垣水龍圖'),
    (121, 144, '歸厚錄（化氣至祔葬十六章、黃白二氣、附辨中元餘氣）'), (145, 145, '還元章、陽基章'),
    (146, 148, '陽基章'), (149, 152, '從厚錄上中下卷（卷四終）'), (153, 153, '末頁：出版者印記「文明」'),
]
BLANK = {10, 16, 32, 34, 112}  # 只有版心、正文空白（墨迹比例 0；看图确认）
TU = {11, 12, 53, 54, 55, 56, 66, 113, 114, 115, 116, 117, 118, 119, 120, 153}
yema = []
for a, b, bu, first in BANXIN:
    for p in range(a, b + 1):
        pian = [t for x, y, t in PIAN if x <= p <= y]
        ok('S2 每页恰有一个篇章', len(pian) == 1, p)
        st = '空白（只有版心）' if p in BLANK else ('图' if p in TU else '已录')
        e = {'pdf': p, 'banxin': None if bu is None else f'{bu}　{cnum(first + p - a)}',
             'bu': bu, 'ye': None if bu is None else first + p - a, 'pian': pian[0], 'status': st,
             'zoom': p in zoomed}
        yema.append(e)
ok('S1 页数 153', len(yema) == 153)
ok('S2 PDF 页连续无漏无重', [e['pdf'] for e in yema] == list(range(1, 154)))
for a, b, bu, first in BANXIN:
    if bu:
        yes = [e['ye'] for e in yema if a <= e['pdf'] <= b]
        ok('S2 版心叶次逐页递增 1', yes == list(range(first, first + b - a + 1)), bu)
ok('S2 状态计数', {s: sum(e['status'] == s for e in yema) for s in ('已录', '图', '空白（只有版心）')}
   == {'已录': 153 - 16 - 5, '图': 16, '空白（只有版心）': 5})
ok('S2 卷首末：p024 青囊經終、p050 卷二終、p110 卷三終、p152 卷四終',
   all(any(k in e['pian'] for k in ks) for e, ks in ((yema[23], ['終']), (yema[49], ['卷二終']), (yema[109], ['卷三終']), (yema[151], ['卷四終']))))

if len(sys.argv) > 1:
    import fitz
    raw = Path(sys.argv[1]).read_bytes()
    ok('S1 字节数', len(raw) == NBYTES, len(raw))
    ok('S1 sha256', hashlib.sha256(raw).hexdigest() == SHA)
    doc = fitz.open(sys.argv[1])
    ok('S1 PDF 页数', doc.page_count == 153)
    ok('S1 无文字层', sum(len(p.get_text()) for p in doc) == 0)
    blank = set()
    for i, pg in enumerate(doc, 1):
        r = pg.rect
        pm = pg.get_pixmap(matrix=fitz.Matrix(0.5, 0.5), colorspace=fitz.csGRAY,
                           clip=fitz.Rect(r.x0 + r.width * .22, r.y0 + r.height * .05, r.x1 - r.width * .22, r.y1 - r.height * .05))
        if sum(1 for v in pm.samples if v < 110) == 0:
            blank.add(i)
    ok('S2 空白页与看图一致', blank == BLANK, sorted(blank))

# ---------------------------------------------------------------- 本书推算表（lifa）
GUA_BITS = {'乾': '111', '兌': '110', '離': '101', '震': '100', '巽': '011', '坎': '010', '艮': '001', '坤': '000'}  # 下中上
BITS_GUA = {v: k for k, v in GUA_BITS.items()}
HOUTIAN = {'坎': 1, '坤': 2, '震': 3, '巽': 4, '乾': 6, '兌': 7, '艮': 8, '離': 9}
XIANTIAN = {'乾': 1, '兌': 2, '離': 3, '震': 4, '巽': 5, '坎': 6, '艮': 7, '坤': 8}
HOU_POS = {'坎': '北', '艮': '東北', '震': '東', '巽': '東南', '離': '南', '坤': '西南', '兌': '西', '乾': '西北'}

# 定卦章 p135–136：「丙丁是離，壬癸坎斷」「正以干輔，維以支贊」，戊己歸中
GUI_GUA = {'坎': '壬子癸', '艮': '丑艮寅', '震': '甲卯乙', '巽': '辰巽巳', '離': '丙午丁', '坤': '未坤申', '兌': '庚酉辛', '乾': '戌乾亥'}
SHAN_GUA = {s: g for g, ss in GUI_GUA.items() for s in ss}
ok('S5 歸卦 24 山各一卦', sorted(SHAN_GUA) == sorted(SHAN24))
ok('S5 歸卦三山在羅經上相連、卦居中山', all(
    ''.join(SHAN24[(SHAN24.index(ss[1]) + d) % 24] for d in (-1, 0, 1)) == ss for ss in GUI_GUA.values()))
ok('S5 四正以干輔（兩旁是天干）、四維以支贊（兩旁是地支）', all(
    (ss[0] in GAN and ss[2] in GAN and ss[1] in ZHI) if g in '坎震離兌' else (ss[0] in ZHI and ss[2] in ZHI and ss[1] == g)
    for g, ss in GUI_GUA.items()))
ok('S5 戊己不入二十四山', '戊' not in SHAN24 and '己' not in SHAN24)
ok('S5 本書例：申坤宮、庚兌宮、壬坎宮、乙震宮（p136、p140）',
   (SHAN_GUA['申'], SHAN_GUA['庚'], SHAN_GUA['壬'], SHAN_GUA['乙']) == ('坤', '兌', '坎', '震'))

SANYUAN = [  # 審運章 p137 經文；段落依冷謙註上元例（坎先管二十年，甲申入坤，甲辰入震）
    {'yuan': '上元', 'tong': (1, '坎'), 'zuo': [(2, '坤'), (3, '震')]},
    {'yuan': '中元', 'tong': (4, '巽'), 'zuo': [(5, '中'), (6, '乾')]},
    {'yuan': '下元', 'tong': (7, '兌'), 'zuo': [(8, '艮'), (9, '離')]},
]
DUAN = [('甲子', '癸未'), ('甲申', '癸卯'), ('甲辰', '癸亥')]
ok('S5 三元九數 1–9 依次', [n for y in SANYUAN for n, _ in [y['tong']] + y['zuo']] == list(range(1, 10)))
ok('S5 三元統佐之卦即後天洛書配數', all(HOUTIAN.get(g, 5) == n for y in SANYUAN for n, g in [y['tong']] + y['zuo']))
ok('S5 每段 20 年、三段合一甲子', [JIAZI.index(b) - JIAZI.index(a) + 1 for a, b in DUAN] == [20, 20, 20]
   and JIAZI.index(DUAN[0][0]) == 0 and JIAZI.index(DUAN[2][1]) == 59)

JIUXING = [  # 星符章冷謙註 p133（散句）：星、數色、九宮五行、星五行；宮位卦據 p137–138 補（B010）
    ('貪狼', '一白', '水', '木'), ('巨門', '二黑', '土', '土'), ('祿存', '三碧', '木', '土'), ('文曲', '四綠', '木', '水'),
    ('廉貞', '五黃', '土', '火'), ('武曲', '六白', '金', '金'), ('破軍', '七赤', '金', '金'), ('輔', '八白', '土', '土'),
    ('弼', '九紫', '火', '金')]
NUM_GUA = {n: g for g, n in HOUTIAN.items()}
LUOSHU_WX = {1: '水', 2: '土', 3: '木', 4: '木', 5: '土', 6: '金', 7: '金', 8: '土', 9: '火'}  # 洛書九宮通行配
ok('S5 九星九宮五行與通行洛書配五行一致', all(LUOSHU_WX[i + 1] == r[2] for i, r in enumerate(JIUXING)))
ok('S5 九星數色次序一…九', [r[1][0] for r in JIUXING] == list('一二三四五六七八九'))

DUIGONG = [('離', '坎'), ('兌', '震'), ('巽', '乾'), ('坤', '艮')]  # 巨浸、原隰、從厚錄：近水取對宮之氣
ok('S5 對宮取氣四對都是洛書合十', all(HOUTIAN[a] + HOUTIAN[b] == 10 for a, b in DUIGONG))
YUQI = [(1, 9), (2, 8), (3, 7), (4, 6)]  # 附辨中元餘氣 p138–139
ok('S5 附辨對宮相合成十', all(a + b == 10 for a, b in YUQI))

# 河洛（p011 圖；p017–p030 說）
HETU = [  # 生數、成數、五行、方位、內標籤（生數之位）、外標籤（成數之數）——p011 逐點數過（C023）
    (1, 6, '水', '北', '太陽之位', '太陰之數'), (2, 7, '火', '南', '少陰之位', '少陽之數'),
    (3, 8, '木', '東', '少陽之位', '少陰之數'), (4, 9, '金', '西', '太陰之位', '太陽之數'), (5, 10, '土', '中', '中五立極', '中五立極')]
SIXIANG = [('太陽', 1, 9, '乾兌', '乾', '兌'), ('少陰', 2, 8, '離震', '離', '震'), ('少陽', 3, 7, '坎巽', '坎', '巽'),
           ('太陰', 4, 6, '坤艮', '坤', '艮')]  # 畫卦說 p029：四象位、數，所生二卦，得數之卦，得位之卦
ok('S5 河圖成數＝生數＋5', all(b == a + 5 for a, b, *_ in HETU))
ok('S5 四象位＋數＝10', all(w + s == 10 for _, w, s, *_ in SIXIANG))
pos = {n: x for x, n, *_ in SIXIANG}
num = {n: x for x, _, n, *_ in SIXIANG}
ok('S5 河圖圖上標籤（p011）與畫卦說四象位數（p029）互合',
   all(r[4] == f'{pos[r[0]]}之位' and r[5] == f'{num[r[1]]}之數' for r in HETU[:4]))
ok('S5 四象所生二卦先天序相鄰（乾1兌2、離3震4、巽5坎6、艮7坤8）',
   all(abs(XIANTIAN[a] - XIANTIAN[b]) == 1 for _, _, _, _, a, b in SIXIANG))
LUOSHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]  # 上南下北、左東右西
ok('S5 洛書縱橫斜皆十五', all(sum(r) == 15 for r in LUOSHU) and all(sum(LUOSHU[i][j] for i in range(3)) == 15 for j in range(3))
   and LUOSHU[0][0] + LUOSHU[1][1] + LUOSHU[2][2] == 15 and LUOSHU[0][2] + LUOSHU[1][1] + LUOSHU[2][0] == 15)
GRID = {'東南': (0, 0), '南': (0, 1), '西南': (0, 2), '東': (1, 0), '中': (1, 1), '西': (1, 2), '東北': (2, 0), '北': (2, 1), '西北': (2, 2)}
ok('S5 洛書九宮與後天配數、後天方位同位', all(LUOSHU[GRID[HOU_POS[g]][0]][GRID[HOU_POS[g]][1]] == n for g, n in HOUTIAN.items()))
LUOSHU_TU = [  # p011 洛書八方放射線兩段（C008；西、西南末字倒小，形近「成水」「成火」，按本例讀「成火」「生火」）
    ('北', 1, '太陽之位', '一變生水'), ('西北', 6, '太陰之數', '六化成水'), ('西', 7, '少陽之數', '七變成火'),
    ('西南', 2, '少陰之位', '二化生火'), ('南', 9, '太陽之數', '九變成金'), ('東南', 4, '太陰之位', '四化生金'),
    ('東', 3, '少陽之位', '三變生木'), ('東北', 8, '少陰之數', '八化成木')]
hw = {a: w for a, b, w, *_ in HETU}
hw.update({b: w for a, b, w, *_ in HETU})
ok('S5 洛書放射線：位／數標籤與四象位數互合、五行與河圖同數同行',
   all((lab == f'{pos[n]}之位' if n <= 4 else lab == f'{num[n]}之數') and t[-1] == hw[n] for _, n, lab, t in LUOSHU_TU))
XIAN_POS = {'乾': '南', '兌': '東南', '離': '東', '震': '東北', '巽': '西南', '坎': '西', '艮': '西北', '坤': '北'}  # p012
LAOSHAO = {'乾': '老陽', '兌': '少陰', '離': '少陰', '震': '少陽', '巽': '少陰', '坎': '少陽', '艮': '少陽', '坤': '老陰'}  # p012 圖注
ok('S5 先天八卦對位爻爻相反', all(int(GUA_BITS[a], 2) + int(GUA_BITS[b], 2) == 7 for a in XIAN_POS for b in XIAN_POS
                         if {XIAN_POS[a], XIAN_POS[b]} in ({'南', '北'}, {'東', '西'}, {'東南', '西北'}, {'東北', '西南'})))
WUXING_XING = [('木', '歲星', '東', '春', '仁'), ('火', '熒惑', '南', '夏', '禮'), ('土', '填星', '中央', '季夏', '信'),
               ('金', '太白', '西', '秋', '義'), ('水', '辰星', '北', '冬', '智')]  # 青囊經中卷傳 p021
SU4 = {'東': '角亢氐房心尾箕', '北': '斗牛女虛危室壁', '西': '奎婁胃昴畢觜參', '南': '井鬼柳星張翼軫'}
QIZHENG = {'日': '房虛昴星', '月': '心危畢張', '木': '角斗奎井', '火': '尾室觜翼', '金': '亢牛婁鬼', '水': '箕壁參軫', '土': '氐女胃柳'}
allsu = ''.join(SU4.values())
ok('S5 二十八宿 28 個不重', len(allsu) == 28 == len(set(allsu)))
ok('S5 七政各配四宿、四方各一、合起來恰 28 宿', sorted(''.join(QIZHENG.values())) == sorted(allsu) and all(
    sorted(next(d for d, s in SU4.items() if c in s) for c in v) == sorted(SU4) for v in QIZHENG.values()))
ok('S5 七政配宿即二十八宿值日七曜循環（角木亢金氐土房日心月尾火箕水）',
   [next(k for k, v in QIZHENG.items() if c in v) for c in '角亢氐房心尾箕'] == list('木金土日月火水'))
SHULI = {'老陽策': 9 * 4, '老陰策': 6 * 4, '少陰策': 8 * 4, '少陽策': 7 * 4, '乾策': 36 * 6, '坤策': 24 * 6,
         '萬物之數': 192 * 36 + 192 * 24, '大衍': 3 + 10 + 36 + 1}  # 重卦說 p035–036
ok('S5 重卦說數理', SHULI['乾策'] + SHULI['坤策'] == 360 and SHULI['萬物之數'] == 11520 and SHULI['大衍'] == 50
   and SHULI['老陽策'] == 36 and SHULI['少陽策'] == 28)

# 諸家五行二十五條（p057–p062）——作者逐條斥為「偽造」或「借用」，照原書列出備查，不入本 App 判定
ZHENG_WX = {'木': '甲乙寅卯', '火': '丙丁巳午', '金': '庚辛申酉', '水': '壬癸亥子', '土（中央）': '戊己', '土（四隅）': '辰戌丑未'}
ok('S5 正五行位含十干十二支各一次', sorted(''.join(ZHENG_WX.values())) == sorted(GAN + ZHI))
BAGUA_WX = {'乾': '金', '坤': '土', '艮': '土', '兌': '金', '震': '木', '巽': '木', '坎': '水', '離': '火'}
SHENG_ORDER = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絕', '胎', '養']
CHANGSHENG_PRINTED = {'甲': '亥', '乙': '午'}  # 原文例：甲陽木長生亥順行、乙陰木長生午逆行，「餘倣此」
CHANGSHENG_BU = {'丙': '寅', '戊': '寅', '庚': '巳', '壬': '申', '丁': '酉', '己': '酉', '辛': '子', '癸': '卯'}  # 按例補（非原文）
CS = dict(CHANGSHENG_PRINTED, **CHANGSHENG_BU)


def cs_pos(gan, stage):
    i = ZHI.index(CS[gan]) + (1 if GAN.index(gan) % 2 == 0 else -1) * SHENG_ORDER.index(stage)
    return ZHI[i % 12]


ok('S5 長生原文例：甲沐浴子、乙沐浴巳', cs_pos('甲', '沐浴') == '子' and cs_pos('乙', '沐浴') == '巳')
SANHE = {'水': '申子辰', '木': '亥卯未', '火': '寅午戌', '金': '巳酉丑'}
ok('S5 三合即長生、帝旺、墓三位（陽干）', all(SANHE[w] == cs_pos(g, '長生') + cs_pos(g, '帝旺') + cs_pos(g, '墓')
                                    for w, g in (('水', '壬'), ('木', '甲'), ('火', '丙'), ('金', '庚'))))
SHUANGSHAN_PRINTED = {'水': '坤壬乙', '木': '乾甲丁'}
SHUANGSHAN_BU = {'火': '艮丙辛', '金': '巽庚癸'}
ok('S5 雙山：三合每支配羅經上前一位之干維（p057「三合後一位之干」）', all(
    ''.join(SHAN24[SHAN24.index(z) - 1] for z in SANHE[w]) == v for w, v in dict(SHUANGSHAN_PRINTED, **SHUANGSHAN_BU).items()))
MUKU = {'乙丙': '戌', '辛壬': '辰', '丁庚': '丑', '癸甲': '未'}  # p058「乙丙交而趨戌…金羊收癸甲之靈」
ok('S5 墓庫各干之墓與長生十二宮推得一致', all(cs_pos(g, '墓') == z for gs, z in MUKU.items() for g in gs))
NAJIA = {'乾': '甲', '坎': '癸申辰', '艮': '丙', '震': '庚亥未', '巽': '辛', '離': '壬寅戌', '坤': '乙', '兌': '丁巳丑'}  # p058
ok('S5 納甲：所納十六干支加八卦本位（四維卦、子午卯酉）恰為二十四山', sorted(''.join(NAJIA.values()) + '乾坤艮巽子午卯酉') == sorted(SHAN24))
JINGYIN, JINGYANG = '震庚亥未兌丁巳丑艮丙巽辛', '離壬寅戌坎癸申辰乾甲坤乙'  # p058
ok('S5 淨陰淨陽＝納甲所屬卦之陰陽（乾坤坎離陽、震巽艮兌陰）',
   JINGYANG == ''.join(g + NAJIA[g] for g in '離坎乾坤') and JINGYIN == ''.join(g + NAJIA[g] for g in '震兌艮巽'))
XIAOXUANKONG = {'火': '丙丁乙酉', '金': '乾坤卯午', '木': '亥癸艮甲', '土': '戌庚丑未', '水': '子寅辰巽辛巳申壬'}  # p058
ok('S5 小玄空 24 山各一', sorted(''.join(XIAOXUANKONG.values())) == sorted(SHAN24))
DAXUANKONG = [('一龍', '乾丙乙子寅辰', '金'), ('二龍', '艮庚丁卯巳未', '水'), ('三龍', '巽辛壬午申戌', '木'),
              ('四龍', '坤甲癸酉亥丑', '火')]  # p058–059
ok('S5 大玄空四經 24 山各一、每經六山', sorted(''.join(x[1] for x in DAXUANKONG)) == sorted(SHAN24)
   and all(len(x[1]) == 6 for x in DAXUANKONG))
SANGUA = [('東卦', '寅甲卯乙辰巽巳丙', '木'), ('西卦', '申庚酉辛戌乾亥壬', '金'), ('南北卦·南', '午丁未坤', '火'),
          ('南北卦·北', '子癸丑艮', '水')]  # p059「以寅至丙八位…以午至坤四位、子至艮四位為南北共一卦」
ok('S5 三卦各段在羅經上相連、合 24 山', sorted(''.join(x[1] for x in SANGUA)) == sorted(SHAN24) and all(
    ''.join(SHAN24[(SHAN24.index(x[1][0]) + k) % 24] for k in range(len(x[1]))) == x[1] for x in SANGUA))
HONGFAN = {'水': '甲寅辰巽戌坎申辛', '木': '艮震巳', '火': '離壬丙乙', '金': '兌丁乾亥', '土': '丑癸坤庚未'}
HONGFAN_PRINTED = '甲寅辰巽入江水，戊坎申辛水亦同，尺震巳上原屬木，離壬丙乙火為宗，兌丁乾亥金生處，丑癸坤庚未土中'
HONGFAN_NOTE = '印本「入江水」「戊坎」「尺震巳上」據 B090《羅經解定》洪範訣改作「大江水」「戌坎」「艮震巳山」（疑誤表 C043–C046）'
hf = {('子' if s == '坎' else '午' if s == '離' else '卯' if s == '震' else '酉' if s == '兌' else s): w
      for w, ss in HONGFAN.items() for s in ss}
ok('S5 洪範五行 24 山各一', sorted(hf) == sorted(SHAN24))
HONGFAN_SHEN = [('長生位', '傳送', '丁財'), ('對宮病方', '官國', '官貴'), ('冠帶前一卦', '穀將', '倉庫'),
                ('衰前一卦', '天柱', '壽命'), ('墓前一卦', '勾陳', '子孫忠孝'), ('胎絕二宮', '宗廟', '水出此則吉')]  # p059
LU = {'甲': '寅', '乙': '卯', '丙': '巳', '丁': '午', '戊': '巳', '己': '午', '庚': '申', '辛': '酉', '壬': '亥', '癸': '子'}
ok('S5 祿＝長生十二宮之臨官', all(cs_pos(g, '臨官') == z for g, z in LU.items()))
GUIREN = {'甲戊庚': '丑未', '乙己': '子申', '丙丁': '亥酉', '壬癸': '卯巳', '辛': '午寅'}  # p059「甲戊庚牛羊…六辛逢馬虎」
ok('S5 貴人十干各一', sorted(''.join(GUIREN)) == sorted(GAN))
YIMA = {'申子辰': '寅', '亥卯未': '巳', '寅午戌': '申', '巳酉丑': '亥'}
ok('S5 驛馬＝三合首支之衝', all(ZHI[(ZHI.index(k[0]) + 6) % 12] == v for k, v in YIMA.items()))
LUSHANG = {'乾': {'正馬': '甲', '借馬': '丙', '正祿': '辛'}, '巽': {'正馬': '辛', '正祿': '甲'},
           '艮': {'正馬': '丙', '正祿': '乙'}, '坤': {'正馬': '乙', '正祿': '丙'}}  # p059–060 歌（C047、C048）
SHEWEN = {'大赦文': '乾艮巽坤', '小赦文': '甲庚丙壬', '又一說': '丙丁庚'}  # p060
BAYAO = {'坎': '辰', '坤': '卯', '震': '申', '巽': '酉', '乾': '午', '兌': '巳', '艮': '寅', '離': '亥'}  # p060「坎龍坤兔震山猴…」
# 京房八宮納支（內三爻、外三爻）：陽卦順、陰卦逆
NAZHI = {'乾': '子寅辰午申戌', '震': '子寅辰午申戌', '坎': '寅辰午申戌子', '艮': '辰午申戌子寅',
         '坤': '未巳卯丑亥酉', '巽': '丑亥酉未巳卯', '離': '卯丑亥酉未巳', '兌': '巳卯丑亥酉未'}
ZWX = dict(zip(ZHI, '水土木木土火火土金金土水'))
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}  # A 克 B
ok('S5 八曜煞即本卦官鬼爻（p060 解：乾四爻午火克乾金）',
   all(z in NAZHI[g] and KE[ZWX[z]] == BAGUA_WX[g] for g, z in BAYAO.items()))
HUANGQUAN = {'庚丁': '坤', '乙丙': '巽', '甲癸': '艮', '辛壬': '乾'}  # p060
ok('S5 黃泉＝干墓所在卦之對沖（p060 解：甲癸墓未屬坤，坤艮相衝）',
   all(HUANGQUAN[gs] == {'坤': '艮', '艮': '坤', '乾': '巽', '巽': '乾'}[SHAN_GUA[cs_pos(g, '墓')]] for gs in HUANGQUAN for g in gs))
QIYAO = [('墓', '破軍'), ('絕胎', '祿存'), ('養長生', '貪狼'), ('沐浴冠帶', '文曲'), ('臨官帝旺', '武曲'), ('衰', '巨門'),
         ('病死', '廉貞')]  # p060；「臨官」印本作「語官」（C049 據 B091 改）
ok('S5 七曜收納十二宮各一', sorted(re.findall('長生|沐浴|冠帶|臨官|帝旺|衰|病|死|墓|絕|胎|養', ''.join(a for a, _ in QIYAO)))
   == sorted(SHENG_ORDER))
SANYANG = {'三陽': '巽丙丁', '六建': {'天建': '亥', '地建': '艮', '人建': '丁', '財建': '卯', '祿建': '巽', '馬建': '丙'},
           '三吉': '亥卯庚', '六秀': '艮丙巽辛兌丁'}  # p060；「三吉」印本作「三建」（C050 據標題改）


def fan(gua):  # 翻卦翻星（p061）：本卦為地母，對宮為天父起貪狼，依中下中上中下中變爻
    seq, cur = [], {'乾': '巽', '巽': '乾', '坤': '艮', '艮': '坤', '坎': '離', '離': '坎', '震': '兌', '兌': '震'}[gua]
    seq.append(cur)
    for yao in '中下中上中下中':
        b = list(GUA_BITS[cur]); k = '下中上'.index(yao); b[k] = '1' if b[k] == '0' else '0'
        cur = BITS_GUA[''.join(b)]; seq.append(cur)
    return seq


STARS8 = ['貪狼', '巨門', '祿存', '文曲', '廉貞', '武曲', '破軍', '輔（弼併入）']
FANGUA_PRINTED = {'坤': ['艮', '巽', '乾', '離', '震', '兌', '坎', '坤']}
ok('S5 翻卦：按規則推坤山得原書例', fan('坤') == FANGUA_PRINTED['坤'])
ok('S5 翻卦：坤山貪巨武三吉所在卦納干＝六秀', ''.join(g + NAJIA[g][0] for g in (fan('坤')[0], fan('坤')[1], fan('坤')[5])) == '艮丙巽辛兌丁'
   and sorted(SANYANG['六秀']) == sorted('艮丙巽辛兌丁'))
FANGUA_TUI = {g: dict(zip(STARS8, fan(g))) for g in GUA_BITS}  # 其餘七卦按同法推（非原文）
MINGGUA_QI = {'上元': {'男': 1, '女': 5}, '中元': {'男': 4, '女': 2}, '下元': {'男': 7, '女': 8}}  # p061 歌
JI5 = {'女': '艮', '男': '坤'}  # 「五女寄艮五男坤」


def minggong(yuan, sex, gz):
    k, n = JIAZI.index(gz), MINGGUA_QI[yuan][sex]
    v = (n - 1 + (-k if sex == '男' else k)) % 9 + 1
    return JI5[sex] if v == 5 else NUM_GUA[v]


ok('S5 命卦原書例：上元丁卯男福德宮兌', minggong('上元', '男', '丁卯') == '兌')
EAST4, WEST4 = '震巽坎離', '乾坤兌艮'
YOUNIAN8 = [('生氣', '貪狼', '吉'), ('天醫', '巨門', '吉'), ('禍害', '祿存', '凶'), ('六煞', '文曲', '凶'), ('五鬼', '廉貞', '凶'),
            ('延年', '武曲', '吉'), ('絕命', '破軍', '凶'), ('伏吟', '輔弼', '存而不用')]  # p061
KOUJUE = {'乾': '六天五禍絕延生', '坎': '五天生延絕禍六', '艮': '六絕禍生延天五', '震': '延生禍絕五天六',
          '巽': '天五六禍生絕延', '離': '六五絕延禍生天', '坤': '天延絕生禍五六', '兌': '生禍延絕六五天'}  # p062
HOU_SHUN = list('乾坎艮震巽離坤兌')
ABBR = {'六': '六煞', '天': '天醫', '五': '五鬼', '禍': '禍害', '絕': '絕命', '延': '延年', '生': '生氣'}
DAYOUNIAN = {}
for zh, kj in KOUJUE.items():
    i = HOU_SHUN.index(zh)
    DAYOUNIAN[zh] = {HOU_SHUN[(i + 1 + k) % 8]: ABBR[c] for k, c in enumerate(kj)}
    DAYOUNIAN[zh][zh] = '伏吟'


def bianyao(g):  # 通行八宅變爻法：上→生氣，中→五鬼，下→延年，中→六煞，上→禍害，中→天醫，下→絕命
    out, cur = {g: '伏吟'}, g
    for yao, nm in zip('上中下中上中下', ['生氣', '五鬼', '延年', '六煞', '禍害', '天醫', '絕命']):
        b = list(GUA_BITS[cur]); k = '下中上'.index(yao); b[k] = '1' if b[k] == '0' else '0'
        cur = BITS_GUA[''.join(b)]; out[cur] = nm
    return out


ok('S5 大遊年口訣（p062）展開與變爻法推得的八宅表 64 格全同', all(DAYOUNIAN[g] == bianyao(g) for g in GUA_BITS))
ok('S5 東四西四：東四宅中東四方全吉、西四方全凶', all(
    (DAYOUNIAN[z][g] in ('生氣', '天醫', '延年', '伏吟')) == ((z in EAST4) == (g in EAST4)) for z in GUA_BITS for g in GUA_BITS))
SHENMING = {'子': '帝座', '午': '龍墀', '卯': '將軍', '酉': '華蓋', '辰': '天罡', '戌': '地劫', '丑': '天弔', '未': '天殺',
            '寅': '金籍', '申': '玉印', '巳': '金枝', '亥': '玉葉', '乾': '龍樓', '巽': '寶殿', '艮': '鳳閣', '坤': '寶蓋',
            '甲': '鬼劫', '庚': '劫殺', '丙': '帝釋', '壬': '八武', '乙': '功曹', '辛': '值符', '丁': '帝輦', '癸': '鑾駕'}  # p064
ok('S5 二十四山神名 24 山各一', sorted(SHENMING) == sorted(SHAN24))

# 與已收他書同表互核：B078《永吉通書》卷八各山「洪范属X墓运在Y」
b078 = json.loads((DATA / 'B078-24shan.json').read_text(encoding='utf-8'))
MU = {'辰': '水', '未': '木', '戌': '火', '丑': '金'}  # 水土墓辰（洪範土同水論墓，取通行）
hit = 0
for s in b078['shan']:
    m = re.search(r'洪范属.{0,3}墓运在(.)', ' '.join(s['text']))
    if m:
        w = MU[m.group(1)]
        ok(f'S5 洪範與 B078 卷八 {s["shan"]}山墓運互合', hf[s['shan']] == w or (hf[s['shan']] == '土' and w == '水'),
           (s['shan'], hf[s['shan']], w))
        hit += 1
ok('S5 B078 互核覆蓋 24 山', hit == 24, hit)

lifa = {
    '_source': SRC, '_review': REVIEW,
    '_note': '本书推算表。凡原書只給原則或一例、其餘按例推出者，標「推」；原印字誤者記 printed／value／note（對應 books/B049/yiwu.tsv 編號）。'
             '「諸家五行」各表本書作者逐條斥為偽造或借用，只作知識備查，不進 App 判定。',
    '三元九運': {'page': 'p137–p138（審運章經文、冷謙註）', 'printed': '經文「上元一統，黑碧佐治；中元四統，五六鼎峙；下元七統，八九迭制」；'
                 '冷謙註印本「中元甲子四綠巽為統龍，八白艮九紫離輔之」脫中元佐與下元統一段（B016）',
             'yuan': [{'元': y['yuan'], '統': f'{y["tong"][0]}{y["tong"][1]}',
                       '佐': [f'{n}{g}' for n, g in y['zuo']],
                       '段': [{'年': f'{a}–{b}', '主': f'{n}{g}'} for (a, b), (n, g) in zip(DUAN, [y['tong']] + y['zuo'])]}
                      for y in SANYUAN],
             'note': '段落依冷謙註上元例（坎先管二十年，甲申入坤，甲辰入震）推到中、下元；中元第二段五黃居中無卦，書未言用法（p138「五則交於中」）。'
                     '書中沒有公元起點（通行以 1864 年甲子為上元起，不出本書）。'},
    '二十四山歸卦': {'page': 'p135–p136（定卦章）', 'rule': '丙丁是離，壬癸坎斷；正以干輔，維以支贊；戊己歸中',
                'value': {g: list(ss) for g, ss in GUI_GUA.items()},
                'note': '書只給原則，三山全表按原則排出（推），與書中各例相合；平洋陰陽隨卦（p136），書未列各卦屬陰屬陽。'},
    '九星九宮': {'page': 'p133（星符章冷謙註）；宮位卦據 p137、p138 補（B010）',
             'cols': ['星', '數色', '九宮五行', '星五行', '宮位卦'],
             'rows': [list(r) + [NUM_GUA.get(i + 1, '中')] for i, r in enumerate(JIUXING)],
             'note': '原文是散句不是表；星名原作「輔」「弼」（B035）。'},
    '對宮取氣': {'page': 'p141–p142（巨浸、原隰）、p148–p150（從厚錄）', 'value': [list(x) for x in DUIGONG]},
    '附辨中元餘氣對宮': {'page': 'p138–p139（蔣國）', 'value': [list(x) for x in YUQI],
                  'note': '天元一二三數進，地元九八七數退；巽四為天元外餘氣，乾六為地元外餘氣，五交於中。'},
    '河圖': {'page': 'p011 圖；p017–p018、p025 說', 'cols': ['生數', '成數', '五行', '方位', '內標籤', '外標籤'],
           'rows': [list(r) for r in HETU], 'note': '點數逐點數過（C023）；四隅小字「析一補此爲艮」等（C007）。'},
    '洛書': {'page': 'p011 圖；p019、p027–p028 說', 'grid_上南下北左東右西': LUOSHU,
           '放射線': [list(r) for r in LUOSHU_TU], 'note': '西、西南兩段末字倒小，按本例讀（C008、C017）。'},
    '後天配數': {'page': 'p011 圖下、p137–p138', 'value': HOUTIAN},
    '先天八卦': {'page': 'p012、p029', 'cols': ['卦', '先天序', '方位', '老少'],
             'rows': [[g, XIANTIAN[g], XIAN_POS[g], LAOSHAO[g]] for g in XIANTIAN]},
    '後天八卦方位': {'page': 'p012、p033', 'value': HOU_POS},
    '四象位數': {'page': 'p029–p030（畫卦說）', 'cols': ['四象', '位', '數', '所生二卦', '得數之卦', '得位之卦'],
             'rows': [list(r) for r in SIXIANG], 'note': 'p030「巽坎生於少陰之二七」，「陰」據 p029 改「陽」（C010）。'},
    '五星配五行': {'page': 'p021（青囊經中卷傳）', 'cols': ['五行', '星', '方位', '季令', '五德'], 'rows': [list(r) for r in WUXING_XING]},
    '二十八宿四象': {'page': 'p021', 'value': {k: list(v) for k, v in SU4.items()}},
    '七政配宿': {'page': 'p021', 'value': {k: list(v) for k, v in QIZHENG.items()}},
    '重卦說數理': {'page': 'p035–p036', 'value': SHULI},
    '諸家五行二十五條': {
        'page': 'p057–p062（集前第三）',
        '2 正五行位（後天流行之用，不可辨龍）': {k: list(v) for k, v in ZHENG_WX.items()},
        '3 八卦五行（易象，引入地理為誤）': BAGUA_WX,
        '4 龍氣生旺衰死（偽造，借推命家說）': {'order': SHENG_ORDER, 'printed': {k: v for k, v in CHANGSHENG_PRINTED.items()},
                                     '推': CHANGSHENG_BU, 'rule': '陽干順、陰干逆'},
        '5 三合五行（借用）': SANHE,
        '6 雙山五行（偽造）': {'printed': SHUANGSHAN_PRINTED, '推': SHUANGSHAN_BU},
        '7 墓庫（偽造）': MUKU,
        '8 納甲（借用）': NAJIA,
        '9 淨陰淨陽（偽造）': {'淨陰': JINGYIN, '淨陽': JINGYANG},
        '10 小玄空（偽造）': XIAOXUANKONG,
        '11 大玄空四經五行（偽造）': [list(x) for x in DAXUANKONG],
        '12 三卦五行（偽造）': [list(x) for x in SANGUA],
        '13 洪範五行（偽造）': {'value': HONGFAN, 'printed': HONGFAN_PRINTED, 'note': HONGFAN_NOTE,
                           '神名': [list(x) for x in HONGFAN_SHEN]},
        '14 祿馬貴人（借用）': {'祿': LU, '貴人': GUIREN, '驛馬': YIMA},
        '15 祿上馬上御街（偽造）': LUSHANG,
        '16 咸池水（偽造）': '卯酉陰局、子午陽局；陽局忌陰水破，陰局忌陽水破',
        '17 赦文沙水（偽造）': SHEWEN,
        '18 八曜煞（偽造）': BAYAO,
        '19 鴻門御街水（偽造）': '陽向從本五行長生位起青龍、陰向從大墓起青龍，加六神於地支，陽順陰逆，玄武前一位為御街',
        '20 黃泉（偽造）': HUANGQUAN,
        '21 七曜收納水（偽造）': {'value': [list(x) for x in QIYAO], 'printed': '語官旺', 'note': '「語」據 B091 改「臨」（C049）'},
        '22 三陽六建三吉六秀（謬）': SANYANG,
        '23 翻卦翻星（偽造）': {'printed': {'坤': dict(zip(STARS8, FANGUA_PRINTED['坤']))}, '推': FANGUA_TUI,
                            'rule': '對宮為天父起貪狼，依次變中、下、中、上、中、下、中爻'},
        '24 穿山虎透地龍': '作記號可，推吉凶不可',
        '25 陽宅遊年卦（偽造）': {'命卦起宮': MINGGUA_QI, '中五寄宮': JI5, '東四': EAST4, '西四': WEST4,
                             '八星': [list(x) for x in YOUNIAN8], '大遊年口訣': KOUJUE, '大遊年展開': DAYOUNIAN},
    },
    '二十四山神名': {'page': 'p064（本部補論第 7 條，天玉經坎離水火一節）', 'value': SHENMING,
               'note': '丑「天弔」、壬「八武」印本字清楚，照印本（C051、C052）。'},
}


def lifa_txt():
    L = [f'# B049 本书推算表（{SRC}）', f'# {REVIEW}；机读版 B049-lifa.json；生成脚本 docs/sources/scripts/B049-地理正宗/B049-build.py', '']
    L.append('## 三元九運（p137–p138）')
    for y in lifa['三元九運']['yuan']:
        L.append(f'  {y["元"]}：統 {y["統"]}，佐 {"、".join(y["佐"])}；' + '；'.join(f'{d["年"]} {d["主"]}' for d in y['段']))
    L.append(f'  注：{lifa["三元九運"]["note"]}')
    L += ['', '## 二十四山歸卦（p135–p136）'] + [f'  {g}：{"".join(v)}' for g, v in GUI_GUA.items()]
    L += ['', '## 九星九宮（p133；宮位卦據 p137–p138 補）', '  星　數色　九宮五行　星五行　宮位卦']
    L += ['  ' + '　'.join(r) for r in lifa['九星九宮']['rows']]
    L += ['', '## 對宮取氣：' + '、'.join(f'{a}↔{b}' for a, b in DUIGONG), '## 附辨對宮相合：' + '、'.join(f'{a}+{b}' for a, b in YUQI)]
    L += ['', '## 河圖（p011）'] + [f'  {a}/{b} {w} {d}：{x}／{y}' for a, b, w, d, x, y in HETU]
    L += ['', '## 洛書（p011；上南下北左東右西）'] + ['  ' + ' '.join(map(str, r)) for r in LUOSHU]
    L += ['  放射線：' + '；'.join(f'{d}{n} {lab}·{t}' for d, n, lab, t in LUOSHU_TU)]
    L += ['', '## 先天八卦（p012）：' + '；'.join(f'{g}{XIANTIAN[g]} {XIAN_POS[g]} {LAOSHAO[g]}' for g in XIANTIAN)]
    L += ['## 後天八卦方位：' + '；'.join(f'{g}{HOUTIAN[g]} {HOU_POS[g]}' for g in HOUTIAN)]
    L += ['## 四象位數（p029）：' + '；'.join(f'{a} 位{b} 數{c} 生{d} 得數{e} 得位{f}' for a, b, c, d, e, f in SIXIANG)]
    L += ['## 五星（p021）：' + '；'.join('/'.join(r) for r in WUXING_XING)]
    L += ['## 二十八宿四象（p021）：' + '；'.join(f'{k}{v}' for k, v in SU4.items())]
    L += ['## 七政配宿（p021）：' + '；'.join(f'{k}{v}' for k, v in QIZHENG.items())]
    L += ['## 重卦說數理（p035–p036）：' + '；'.join(f'{k}{v}' for k, v in SHULI.items())]
    L += ['', '## 諸家五行二十五條（p057–p062；作者斥為偽造／借用，只作備查）']
    for k, v in lifa['諸家五行二十五條'].items():
        if k != 'page':
            L.append(f'  {k}：{json.dumps(v, ensure_ascii=False) if not isinstance(v, str) else v}')
    L += ['', '## 二十四山神名（p064）：' + '；'.join(f'{s}{SHENMING[s]}' for s in SHAN24)]
    return '\n'.join(L) + '\n'


# ---------------------------------------------------------------- 整理稿描述性表格（biao）
SKIP = ('覆盖清单', '与黄历「坐山」择日的对接', '存疑', '核定')
kb = KB.read_text(encoding='utf-8').splitlines()
tables, head, cur = [], '', None
for i, line in enumerate(kb, 1):
    if line.startswith('#'):
        head = line.lstrip('#').strip()
    if line.startswith('|'):
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        if cur is None:
            cur = {'heading': head, 'kb_line': i, 'header': cells, 'rows': []}
        elif not all(re.fullmatch(r':?-{3,}:?', c) for c in cells):
            ok('S4 表格各行格數與表頭同', len(cells) == len(cur['header']), (cur['heading'], i))
            cur['rows'].append(cells)
    elif cur is not None:
        if not any(s in cur['heading'] for s in SKIP):
            pg = re.findall(r'p(\d{3})', cur['heading'] + ' ' + ' '.join(cur['header']) + ' ' + ' '.join(' '.join(r) for r in cur['rows']))
            cur['pages'] = sorted(set(int(x) for x in pg))
            tables.append(cur)
        cur = None
ok('S4 整理稿表格數', len(tables) >= 70, len(tables))
for t in tables:
    ok('S4 每表有行', len(t['rows']) > 0, t['heading'])
    ok('S4 每表可追溯到 PDF 頁', len(t['pages']) > 0 or any(k in t['heading'] for k in ('目錄', '卷前圖')), t['heading'])
    for p in t['pages']:
        ok('S4 引頁在 1–153', 1 <= p <= 153, (t['heading'], p))
biao = {'_source': SRC, '_review': REVIEW,
        '_note': '整理稿 docs/knowledge/fengshui/B049-地理辨正疏.md 中全部描述性表格逐表機讀（不含覆蓋清單、存疑核定一覽與 App 對接表）；'
                 '各格照整理稿，整理稿已按 books/B049/yiwu.tsv 核定結論改過；kb_line 為生成時行號。',
        'tables': tables}


def biao_txt():
    L = [f'# B049 整理稿表格機讀版（{SRC}）', f'# {REVIEW}；机读版 B049-biao.json；生成脚本 docs/sources/scripts/B049-地理正宗/B049-build.py', '']
    for n, t in enumerate(tables, 1):
        L.append(f'## {n}. {t["heading"]}（整理稿 L{t["kb_line"]}）')
        L.append('  ' + '｜'.join(t['header']))
        L += ['  ' + '｜'.join(r) for r in t['rows']]
        L.append('')
    return '\n'.join(L)


def yema_txt():
    L = [f'# B049 逐頁頁碼表（{SRC}）', f'# {REVIEW}；机读版 B049-yema.json；版心逐頁看圖核過（footers.py 拼圖）', '',
         'PDF頁｜版心（部類　葉次）｜篇章｜狀態｜放大核字']
    L += [f'p{e["pdf"]:03d}｜{e["banxin"] or "（無版心）"}｜{e["pian"]}｜{e["status"]}｜{"是" if e["zoom"] else ""}' for e in yema]
    return '\n'.join(L) + '\n'


for name, obj, txt in (('yema', {'_source': SRC, '_review': REVIEW, 'sha256': SHA, 'bytes': NBYTES, 'pages': yema}, yema_txt()),
                       ('lifa', lifa, lifa_txt()), ('biao', biao, biao_txt())):
    (DATA / f'B049-{name}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (DATA / f'B049-{name}.txt').write_text(txt, encoding='utf-8')
print(f'自检通过 {len(checks)} 项；表格 {len(tables)} 张（biao）；页 {len(yema)}；疑误 {len(yiwu)} 条；'
      f'空白 {len(BLANK)}；图 {len(TU)}；放大核字页 {sum(e["zoom"] for e in yema)}')
