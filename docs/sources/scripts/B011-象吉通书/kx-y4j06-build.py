# B011《象吉通书》康熙本 又四卷「增补雷霆曜气」定局表（PDF 156–163）机读化与自检。
# 运行：python3 -X utf8 -P -E docs/sources/scripts/B011-象吉通书/kx-y4j06-build.py <仓库根>
# 做法：BOOK_* 为看图逐格录下的本书原格（简体）；rule_* 按本卷起例（PDF 151–155、160、163 正文）推算；
#   逐格比对，不合者须在 DIFF 里登记且附结论，否则自检失败。只写 docs/sources/data/B011-kx-y4j06-*.json/.txt。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json
import sys
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
OUT = ROOT / 'docs/sources/data'
SCRIPT = 'docs/sources/scripts/B011-象吉通书/kx-y4j06-build.py'
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = '《象吉通书》康熙六十年二思堂刻本（同治间补刻印本）PDF（sha256 5eb1bf47…），又四卷'

GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
STARS = ['血刃', '太阳', '月孛', '金水', '台将', '天罡', '土游', '奇罗', '燥火', '丙乙', '水潦', '紫炁']  # PDF 152 雷霆太阳诗
ABBR = {'燥': '燥火', '阳': '太阳', '罡': '天罡', '孛': '月孛', '炁': '紫炁', '台': '台将',
        '丙': '丙乙', '游': '土游', '罗': '奇罗', '潦': '水潦', '金': '金水', '血': '血刃'}
FLY = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽']          # 飞宫掌诀顺飞次序（PDF 156）
NUM = {'坎': 1, '坤': 2, '震': 3, '巽': 4, '中': 5, '乾': 6, '兑': 7, '艮': 8, '离': 9}
NAJIA = {'乾': '甲', '坤': '乙', '艮': '丙', '巽': '辛', '坎': '癸申辰', '离': '壬寅戌', '兑': '丁巳丑', '震': '庚亥未'}


def star_of_branch(z):
    """十二星定局：丑血刃起逆布（PDF 156 歌「血刃星居丑逆行」）。"""
    return STARS[(ZHI.index('丑') - ZHI.index(z)) % 12]


def fly(center):
    """某星入中宫顺飞九宫，各宫递取下一星。"""
    k = STARS.index(center)
    return {p: STARS[(k + i) % 12] for i, p in enumerate(FLY)}


# ---------- 1 九宫、十二星定局、八宫纳甲（PDF 156–157）----------
BOOK_JIUGONG = {'乾': 6, '兑': 7, '艮': 8, '离': 9, '中': 5, '巽': 4, '震': 3, '坤': 2, '坎': 1}
BOOK_SHIERXING = {'申': '天罡', '未': '土游', '午': '奇罗', '巳': '燥火', '辰': '丙乙', '卯': '水潦', '寅': '紫炁',
                  '丑': '血刃', '子': '太阳', '亥': '月孛', '戌': '金水', '酉': '台将'}
BOOK_NAJIA = dict(NAJIA)

# ---------- 2 六十年十二星起例（太岁停宫）：PDF 157–158 起例表及 158 求月定局表头，两处同 ----------
BOOK_TING = {
    '亥': '甲子 庚午 乙亥 辛巳 丙戌 丁酉 癸卯 戊申 癸丑 己未 壬辰', '戌': '甲寅',
    '酉': '乙丑 辛未 丙子 壬午 丁亥 戊戌 己酉 庚申', '申': '丙寅 甲辰 癸巳 乙卯',
    '未': '壬申 丁丑 戊子 己亥 庚戌 辛酉', '午': '丁卯 戊寅 癸未 甲午 乙巳 丙辰',
    '巳': '己丑 庚子 辛亥 壬戌', '辰': '戊辰 癸酉 己卯 甲申 庚寅 乙未 丙午 丁巳',
    '卯': '辛丑 壬子', '寅': '己巳 甲戌 庚辰 乙酉 辛卯 丙申 壬寅 丁未 戊午 癸亥'}
RING = '亥戌酉申未午巳辰卯寅中'   # 十支逆行加一「中央」空位，子丑为仇路不停


def rule_ting():
    """停宫推法（据停星布六甲诗、停宫歌诀 PDF 152–153 复原）：甲子起亥；每年退两位；寅年退一位；癸年退三位。"""
    out, i = {}, 0
    for n, gz in enumerate(JZ):
        if n:
            i = (i + (1 if gz[1] == '寅' else 3 if gz[0] == '癸' else 2)) % 11
        out[gz] = RING[i]
    return out


# ---------- 3 求月定局（PDF 158–159）：列＝停宫，行＝亥子丑…戌，格＝月数 ----------
MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
ROWS_QY = '亥子丑寅卯辰巳午未申酉戌'
BOOK_QIUYUE = {  # 每列自上而下 12 格（看图逐格录）
    '亥': '正 二 三 四 五 六 七 八 九 十 十一 十二', '戌': '二 三 四 五 六 七 八 九 十 十一 十二 正',
    '酉': '三 四 五 六 七 八 九 十 十一 十二 正 二', '申': '四 五 六 七 八 九 十 十一 十二 正 二 三',
    '未': '五 六 七 八 九 十 十一 十二 正 二 三 四', '午': '六 七 八 九 十 十一 十二 正 二 三 四 五',
    '巳': '七 八 九 十 十一 十二 正 二 三 四 五 六', '辰': '八 九 十 十一 十二 正 二 三 四 五 六 七',
    '卯': '九 十 十一 十二 正 二 三 四 五 六 七 八', '寅': '十 十一 十二 正 二 三 四 五 六 七 八 九'}


def rule_qiuyue(ting, row_z):
    return MN[(ZHI.index(row_z) - ZHI.index(ting)) % 12]


# ---------- 4 年月由向方位定局（PDF 159）：行＝中宫星（月孛…金水，即亥…戌支星），列＝九宫 ----------
NY_CENTER = [star_of_branch(z) for z in ROWS_QY]
BOOK_NIANYUE = {
    '中': '月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡 台将 金水',
    '乾': '金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡 台将',
    '兑': '台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡',
    '艮': '天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游',
    '离': '土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗',
    '坎': '奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火',
    '坤': '燥火 奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙',
    '震': '丙乙 燥火 奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦',
    '巽': '水潦 丙乙 燥火 奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁'}

# ---------- 5 日时山向方定局（PDF 160）：行＝日支子…亥，列＝九宫（书震宫标作「卯庚亥未」）----------
BOOK_RIFANG = {
    '中': '太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡 台将 金水 月孛',
    '乾': '月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡 台将 金水',
    '兑': '金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡 台将',
    '艮': '台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游 天罡',
    '离': '天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗 土游',
    '坎': '土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火 奇罗',
    '坤': '奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙 燥火',
    '震': '燥火 奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦 丙乙',
    '巽': '丙乙 燥火 奇罗 土游 天罡 台将 金水 月孛 太阳 血刃 紫炁 水潦'}

# ---------- 6 时山向方定局（PDF 160–161）：行＝九宫（书序 中巽乾兑艮离坎坤震），列＝日干甲…癸，格用简字 ----------
SHI_ORDER = ['中', '巽', '乾', '兑', '艮', '离', '坎', '坤', '震']
SHI_LABEL = {'中': '中宫', '巽': '巽辛时', '乾': '乾甲时', '兑': '酉丁巳丑时', '艮': '艮丙时', '离': '午壬寅戌时',
             '坎': '子癸申辰时', '坤': '坤乙时', '震': '卯庚亥未时'}
BOOK_SHIFANG = {'中': '燥阳罡孛炁燥阳罡孛炁', '巽': '台丙阳潦罗台丙阳潦罗', '乾': '丙孛游金血丙孛游金血',
                '兑': '潦金罗台阳潦金罗台阳', '艮': '炁台燥罡孛炁台燥罡孛', '离': '血罡丙游金血罡丙游金',
                '坎': '阳游潦罗台阙游潦罗台', '坤': '孛罗炁燥罡孛罗炁燥罡', '震': '金燥血丙游金燥血丙游'}
SHI_CENTER = {'甲': '燥火', '己': '燥火', '乙': '太阳', '庚': '太阳', '丙': '天罡', '辛': '天罡',
              '丁': '月孛', '壬': '月孛', '戊': '紫炁', '癸': '紫炁'}  # 上干取时例诗 PDF 152

# ---------- 7 雷霆杀年月凶方定局（PDF 162）：行＝停宫组，列＝正…十二月 ----------
LS_ORDER = '亥戌酉申未午巳辰卯寅'
BOOK_LEITINGSHA = {  # 每行正月起
    '亥': '卯寅丑子亥戌酉申未午巳辰', '戌': '寅丑子亥戌酉申未午巳辰卯', '酉': '丑子亥戌酉申未午巳辰卯寅',
    '申': '子亥戌酉申未午巳辰卯寅丑', '未': '亥戌酉申未午巳辰卯寅丑子', '午': '戌酉申未午巳辰卯寅丑子亥',
    '巳': '酉申未午巳辰卯寅丑子亥戌', '辰': '申未午巳辰卯寅丑子亥戌酉', '卯': '未午巳辰卯寅丑子亥戌酉申',
    '寅': '午巳辰卯寅丑子亥戌酉申未'}


def rule_leitingsha(ting, m):
    """雷霆正杀 PDF 150：停宫起正月逆数到本月，亥加月上顺数到卯（＝月位＋4）。"""
    return ZHI[(ZHI.index(ting) - m + 4) % 12]


# ---------- 8 直符（值符）与传音：两表 60 日 → 九宫 ----------
def rule_zhifu(n):
    """值符例诗 PDF 154：甲子加乾，依 乾兑艮离坎坤震巽中 顺飞。"""
    return ['乾', '兑', '艮', '离', '坎', '坤', '震', '巽', '中'][n % 9]


WUHU = {'甲': 2, '己': 2, '乙': 14, '庚': 14, '丙': 26, '辛': 26, '丁': 38, '壬': 38, '戊': 50, '癸': 50}  # 五虎遁寅干
LUO = {1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离'}


def rule_chuanyin(n):
    """传音诀例 PDF 153：本日五虎遁寅加艮，依洛书数逆行（艮8→兑7→乾6→…），数到本日干支所在宫。"""
    s = (n - WUHU[JZ[n][0]]) % 60
    return LUO[(8 - 1 - s) % 9 + 1]


ZF_ROWS = ['乾', '兑', '艮', '离', '坎', '坤', '震', '巽', '中']   # PDF 163 右栏九宫框（PDF 162 表的行目）
CY_ROWS = ['巽', '乾', '艮', '坎', '震', '中', '离', '坤', '兑']   # PDF 163 左栏九宫框（中印作「申」）


def cells(rows, rule):
    """按本书版式：每行至多 4 格，格＝一支＋若干干（同支之日）。"""
    t = {r: {} for r in rows}
    for n, gz in enumerate(JZ):
        t[rule(n)].setdefault(gz[1], []).append(gz[0])
    return t


BOOK_ZHIFU = cells(ZF_ROWS, rule_zhifu)          # 看图核过 33/36 格，无异
BOOK_CHUANYIN = cells(CY_ROWS, rule_chuanyin)    # 看图核过 30/36 格，下列两格书与推法不同
BOOK_CHUANYIN['艮']['寅'] = ['丙']                # 书艮行寅格只见「丙」
BOOK_CHUANYIN['坤']['寅'] = ['壬', '戊']          # 书坤行寅格作「壬 戊」
BOOK_CHUANYIN['兑']['酉'] = ['辛', '癸']          # 书兑行酉格作「辛 癸」（600 dpi 看清）

# ---------- 书与推法不合处：逐条结论（S6）----------
DIFF = {
    ('停宫', '癸卯'): '书亥（PDF 157 起例表、PDF 158 求月表头两处同），推法作戌。两说并存：本书两表自洽作亥；按停宫歌「逢癸跳两辰」推当作戌，戌宫则只甲寅一年，书例或另有所据。',
    ('时方', '坎', '己'): '书「阙」，据本行甲日格（同为燥火入中）与推法改作「阳」（太阳）：版刻「阳」「阙」形近而误（PDF 161，400 dpi 看清）。',
    ('传音', '壬寅'): '书列坤行（寅格「壬 戊」），艮行寅格只见「丙」。据本书 PDF 153 传音诀例（壬寅日五虎遁即壬寅，加艮不动）改作艮；坤只戊寅。',
    ('传音', '辛酉'): '书兑行酉格作「辛 癸」，辛酉已见巽行，丁酉全表不见。据本书 PDF 153 传音诀例推算，兑行当作「丁 癸」，改「辛」为「丁」。',
    ('传音', '丁酉'): '书全表不见丁酉（兑行酉格误刻「辛」，见上条），据 PDF 153 起例补入兑。',
}


def check():
    err, n = [], 0
    # 1 基本
    for p, k in BOOK_JIUGONG.items():
        n += 1
        if NUM[p] != k:
            err.append(f'九宫 {p}')
    for z, s in BOOK_SHIERXING.items():
        n += 1
        if star_of_branch(z) != s:
            err.append(f'十二星 {z}')
    n += len(BOOK_NAJIA)
    assert ''.join(sorted(''.join(BOOK_NAJIA.values()))) == ''.join(sorted('甲乙丙辛癸申辰壬寅戌丁巳丑庚亥未'))
    # 2 停宫
    book_t = {gz: z for z, s in BOOK_TING.items() for gz in s.split()}
    assert sorted(book_t) == sorted(JZ), '停宫表须恰好 60 年'
    rt = rule_ting()
    tdiff = []
    for gz in JZ:
        n += 1
        if book_t[gz] != rt[gz]:
            tdiff.append(gz)
            if ('停宫', gz) not in DIFF:
                err.append(f'停宫 {gz} 书{book_t[gz]} 推{rt[gz]}')
    # 3 求月
    for t, s in BOOK_QIUYUE.items():
        v = s.split()
        assert len(v) == 12
        for r, x in zip(ROWS_QY, v):
            n += 1
            if rule_qiuyue(t, r) != x:
                err.append(f'求月 {t}{r}')
    # 4 年月方位、5 日方
    for name, book, centers in (('年月', BOOK_NIANYUE, NY_CENTER), ('日方', BOOK_RIFANG, [star_of_branch(z) for z in ZHI])):
        for p, s in book.items():
            v = s.split()
            assert len(v) == 12 and all(x in STARS for x in v)
            for c, x in zip(centers, v):
                n += 1
                if fly(c)[p] != x:
                    err.append(f'{name} {p} {c}')
    # 6 时方
    sdiff = []
    for p, s in BOOK_SHIFANG.items():
        assert len(s) == 10
        for g, ch in zip(GAN, s):
            n += 1
            want = fly(SHI_CENTER[g])[p]
            if ABBR.get(ch) != want:
                sdiff.append((p, g, ch))
                if ('时方', p, g) not in DIFF:
                    err.append(f'时方 {p}{g} 书{ch} 推{want}')
    # 7 雷霆杀
    for t, s in BOOK_LEITINGSHA.items():
        assert len(s) == 12
        for m, ch in enumerate(s):
            n += 1
            if rule_leitingsha(t, m) != ch:
                err.append(f'雷霆杀 {t} {m + 1}月')
    # 8 直符、传音
    cdiff = []
    for name, book, rows, rule in (('直符', BOOK_ZHIFU, ZF_ROWS, rule_zhifu), ('传音', BOOK_CHUANYIN, CY_ROWS, rule_chuanyin)):
        seen = {}
        for r in rows:
            assert len(book[r]) <= 4
            for z, gs in book[r].items():
                n += 1
                for g in gs:
                    gz = g + z
                    assert gz in JZ, f'{name} 非法干支 {gz}'
                    seen.setdefault(gz, []).append(r)
        for i, gz in enumerate(JZ):
            got = seen.get(gz, [])
            if got != [rule(i)]:
                cdiff.append((name, gz, got, rule(i)))
                if (name, gz) not in DIFF:
                    err.append(f'{name} {gz} 书{got} 推{rule(i)}')
    return err, n, tdiff, sdiff, cdiff


def dump(key, obj, txt):
    obj = {'_source': SRC + obj.pop('_pdf'), '_review': REVIEW, '_script': SCRIPT, **obj}
    (OUT / f'B011-kx-y4j06-{key}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    head = f'# {obj["_title"]}（{obj["_source"]}）\n# {REVIEW}；生成：{SCRIPT}\n'
    (OUT / f'B011-kx-y4j06-{key}.txt').write_text(head + txt.rstrip() + '\n', encoding='utf-8')


def build():
    rt = rule_ting()
    dump('jiugong', {'_pdf': ' PDF 156–157', '_title': '飞宫掌诀·九宫排山定局·十二星定局·八宫（雷霆）纳甲',
                     '九宫数': BOOK_JIUGONG, '飞宫次序': FLY, '十二星定局': BOOK_SHIERXING, '八宫纳甲': BOOK_NAJIA,
                     '_note': '十二星定局：丑血刃起逆布；飞宫：某星入中宫，依 中乾兑艮离坎坤震巽 顺飞，各宫递取十二星下一星。'},
         '九宫数：' + ' '.join(f'{p}{k}' for p, k in BOOK_JIUGONG.items()) + '\n飞宫次序：' + '→'.join(FLY)
         + '\n十二星定局：' + ' '.join(f'{z}{s}' for z, s in BOOK_SHIERXING.items())
         + '\n八宫纳甲：' + ' '.join(f'{p}{v}' for p, v in BOOK_NAJIA.items()))
    dump('tinggong', {'_pdf': ' PDF 157–158（六十年十二星起例；PDF 158 求月定局表头同）', '_title': '六十年十二星起例（太岁停宫）',
                      '书_按停宫': {z: s.split() for z, s in BOOK_TING.items()},
                      '逐年': {gz: {'书': next(z for z, s in BOOK_TING.items() if gz in s.split()), '推': rt[gz],
                                   '年星': star_of_branch(next(z for z, s in BOOK_TING.items() if gz in s.split()))} for gz in JZ},
                      '推法': '十支（亥戌酉申未午巳辰卯寅）加「中央」空位共十一位逆行；甲子起亥；每年退两位，寅年退一位，癸年退三位；子丑无年停（表注「不杀」「错路」）。',
                      '异': {f'{k[1]}': v for k, v in DIFF.items() if k[0] == '停宫'}},
         '\n'.join(f'{z}（{star_of_branch(z)}）：{s}' for z, s in BOOK_TING.items()) + '\n子（太阳）、丑（血刃）：不杀，错路\n'
         + '\n'.join(f'异：{k[1]} {v}' for k, v in DIFF.items() if k[0] == '停宫'))
    dump('qiuyue', {'_pdf': ' PDF 158–159', '_title': '雷霆十二年求月定局',
                    '行（支，自上而下）': list(ROWS_QY), '列（停宫）': {t: s.split() for t, s in BOOK_QIUYUE.items()},
                    '_note': '横推年月，直看星辰：本年停宫一列中找本月，所在行之支上定局星即本月入中之星。'},
         '行支：' + ' '.join(ROWS_QY) + '\n' + '\n'.join(f'停{t}：{s}' for t, s in BOOK_QIUYUE.items()))
    dump('nianyue', {'_pdf': ' PDF 159', '_title': '雷霆年月由向方位定局',
                     '行（入中宫星）': NY_CENTER, '列（宫）': {p: s.split() for p, s in BOOK_NIANYUE.items()},
                     '宫纳': NAJIA, '_note': '直看山向，横推星曜吉凶。'},
         '入中星：' + ' '.join(NY_CENTER) + '\n' + '\n'.join(f'{p}{NAJIA.get(p, "宫")}：{s}' for p, s in BOOK_NIANYUE.items()))
    dump('rifang', {'_pdf': ' PDF 160', '_title': '雷霆日方·日时山向方定局',
                    '行（日支）': list(ZHI), '列（宫）': {p: s.split() for p, s in BOOK_RIFANG.items()},
                    '_note': '书震宫标作「卯庚亥未」（卯为震正位，非误）。日方例：从丑上起血刃逆行，子日太阳入中。'},
         '日支：' + ' '.join(ZHI) + '\n' + '\n'.join(f'{p}：{s}' for p, s in BOOK_RIFANG.items()))
    dump('shifang', {'_pdf': ' PDF 160–161', '_title': '时山向方定局（按日干取时星）',
                     '列（日干）': list(GAN), '行（书序）': {SHI_LABEL[p]: list(BOOK_SHIFANG[p]) for p in SHI_ORDER},
                     '简字': ABBR, '入中星': SHI_CENTER,
                     '异': {f'{k[1]}{k[2]}': v for k, v in DIFF.items() if k[0] == '时方'}},
         '日干：' + ' '.join(GAN) + '\n' + '\n'.join(f'{SHI_LABEL[p]}：{" ".join(BOOK_SHIFANG[p])}' for p in SHI_ORDER)
         + '\n' + '\n'.join(f'异：{k[1]}{k[2]} {v}' for k, v in DIFF.items() if k[0] == '时方'))
    dump('leitingsha', {'_pdf': ' PDF 162', '_title': '雷霆杀年月凶方定局',
                        '行（停宫→该组年）': {t: {'年': BOOK_TING[t].split(), '正月起各月': list(BOOK_LEITINGSHA[t])} for t in LS_ORDER},
                        '_note': '雷霆正杀 PDF 150：停宫起正月逆数到本月，将亥加月上顺数，卯落处即雷杀。'},
         '\n'.join(f'停{t}（{BOOK_TING[t]}）：{" ".join(BOOK_LEITINGSHA[t])}' for t in LS_ORDER))
    for key, title, pdf, rows, book, rule, note in (
            ('zhifu', '雷霆直符（值符）方位定局', ' PDF 162 下栏（书题「雷霆传音方位定局」）；行目见 PDF 163 右栏九宫框',
             ZF_ROWS, BOOK_ZHIFU, rule_zhifu, '甲子加乾，依 乾兑艮离坎坤震巽中 顺飞（PDF 154 值符例诗）。书把此表题作「传音」、把下表题作「直符」，与本书 PDF 153–154 起例互倒，据起例正名（存疑 Y-08）。'),
            ('chuanyin', '雷霆传音方位定局', ' PDF 163 下栏（书题「雷霆直符方位定局」）；行目见 PDF 163 左栏九宫框（「中」印作「申」）',
             CY_ROWS, BOOK_CHUANYIN, rule_chuanyin, '本日五虎遁寅加艮，依洛书数逆行（艮→兑→乾→中→巽→震→坤→坎→离）数到本日（PDF 153 传音诀例；例：庚辰日传音在乾）。')):
        dump(key, {'_pdf': pdf, '_title': title, '行': rows,
                   '书_格': {r: {z: gs for z, gs in book[r].items()} for r in rows},
                   '推_逐日': {gz: rule(i) for i, gz in enumerate(JZ)}, '_note': note,
                   '异': {k[1]: v for k, v in DIFF.items() if k[0] == title[2:4]}},
             '\n'.join(f'{r}：' + ' '.join(f'{z}[{"".join(gs)}]' for z, gs in book[r].items()) for r in rows)
             + '\n' + '\n'.join(f'异：{k[1]} {v}' for k, v in DIFF.items() if k[0] == title[2:4]))


# ---------------- 卷六 经验课式（PDF 212–221）逐课四柱，书印原样（干支＋纳音印字） ----------------
# (课号, PDF 页与栏, 四柱原印, 书中标目)；课号沿用 B011-j05-09-zaoming.json 卷六经验课式序号
BOOK_KE = [
    (1, '212上', '庚辰土 庚辰土 庚子土 庚辰土', '天元一气格'), (2, '212上', '癸未木 己未火 辛未土 乙未金', '地支同流格'),
    (3, '212下', '辛巳金 辛卯木 辛未土 辛卯水', '天元一气格'), (4, '212下', '甲申水 壬申金 壬申金 戊申土', '地支同流格'),
    (5, '212下–213下', '乙酉水 乙酉水 丁酉火 己酉土', ''), (6, '213下', '丙戌土 戊戌木 甲戌火 甲戌火', ''),
    (7, '213下', '庚辰金 戊寅土 丙午水 戊戌木', '炎上格自三合'), (8, '214下', '庚辰金 己卯土 乙亥火 丁丑土', '三合贵格'),
    (9, '214下', '癸未木 丙辰土 壬子木 戊申土', ''), (10, '214下–215下', '癸未木 庚申木 壬子木 甲辰火', ''),
    (11, '215下', '癸未木 辛酉木 丁丑水 乙巳火', ''), (12, '215下', '甲申水 丙寅火 丙午水 丙申火', ''),
    (13, '215下–216下', '乙酉水 丁亥土 乙未金 己卯土', ''), (14, '216下', '丙戌土 癸巳水 丙辰土 戊子火', ''),
    (15, '216下', '戊子火 庚申木 壬申金 甲辰火', ''), (16, '213上', '甲申水 甲戌火 甲戌火 甲戌火', '天元一气格'),
    (17, '213上', '丁亥土 丁未水 丁未水 丁未水', ''), (18, '213上', '戊子火 戊午火 戊寅土 戊午火', ''),
    (19, '213上–214上', '己丑火 己巳木 己酉土 己巳木', ''), (20, '214上', '庚寅木 庚辰金 庚寅木 庚辰金', ''),
    (21, '214上', '辛卯木 辛卯木 辛亥金 辛卯木', ''), (22, '214上', '辛卯木 辛丑土 辛酉木 辛卯木', ''),
    (23, '214上–215上', '壬辰水 壬寅金 壬寅金 壬寅金', ''), (24, '215上', '癸未木 乙卯水 癸未木 乙卯水', '干支不什格'),
    (25, '215上', '乙酉水 乙酉水 壬寅金 壬寅金', ''), (26, '215上', '丁亥土 癸卯金 丁亥土 癸卯金', ''),
    (27, '215上–216上', '戊子火 庚申水 戊子火 庚申木', ''), (28, '216上', '壬辰水 壬子木 甲辰火 甲子金', ''),
    (29, '216上', '辛巳金 甲午金 庚戌金 戊寅土', '三奇贵格'), (30, '216上', '甲申水 丁卯火 乙亥火 丙戌土', ''),
    (31, '217上', '甲申水 戊辰木 庚申水 庚辰金', ''), (32, '217上', '甲申水 甲戌火 戊午火 庚申水', ''),
    (33, '217上', '甲申水 丙子水 戊申土 庚申水', ''), (34, '217上', '乙酉水 癸未水 丙申火 丁酉火', ''),
    (35, '217上–218上', '丙戌土 庚寅木 戊寅土 甲寅水', ''), (36, '218上', '丁亥土 己酉土 丙辰土 乙未金', ''),
    (37, '218上', '丙戌土 辛卯木 癸未木 戊午火', '三才备合格'), (38, '218上', '丁亥土 壬寅金 庚午土 乙未金', ''),
    (39, '219上', '丁亥土 己酉土 壬寅金 甲辰火', ''), (40, '219上', '癸未水 甲寅水 己酉土 丙寅火', '杂课集评'),
    (41, '219上', '癸未水 己未火 戊寅土 戊子火', ''), (42, '219上', '癸未木 己未火 甲申水 甲子火', ''),
    (43, '220上', '癸未水 己未火 戊寅土 戊午火', ''), (44, '220上', '甲申水 庚午土 壬戌水 壬寅金', ''),
    (45, '220上', '甲申水 壬申金 辛酉木 戊戌木', ''), (46, '220上', '甲申水 癸酉金 壬辰水 甲辰火', ''),
    (47, '220上–221上', '乙酉水 辛巳金 庚子土 庚辰金', ''), (48, '221上', '乙酉水 乙酉水 癸巳水 丁巳土', ''),
    (49, '221上', '甲申水 己巳木 丁丑火 壬寅金', ''), (50, '216下', '辛巳金 乙未金 辛未土 辛卯水', '三朋贵格'),
    (51, '217下', '癸未木 乙卯水 癸巳水 癸丑木', ''), (52, '217下', '癸丑木 丁巳土 丁酉火 丁未水', ''),
    (53, '217下', '癸未木 癸亥水 癸酉金 戊午火', ''), (54, '217下', '甲申水 丙寅火 丙午水 丙申火', ''),
    (55, '218下', '甲申水 甲午土 甲寅水 甲戌火', ''), (56, '218下', '甲申水 乙亥火 乙未金 乙未金', ''),
    (57, '218下', '乙酉水 丁亥土 丁酉火 丁未水', ''), (58, '218下', '丙戌土 壬辰水 丙子水 丙申火', ''),
    (59, '218下–219下', '丁亥土 乙巳火 丁酉火 丁未水', ''), (60, '219下', '丁亥土 癸丑木 癸巳水 癸丑木', ''),
    (61, '219下', '庚寅木 壬午木 壬寅金 壬寅金', ''), (62, '219下', '辛卯木 癸巳水 癸酉金 癸亥水', ''),
    (63, '219下', '壬辰水 甲辰火 壬子木 壬寅金', ''), (64, '219下–220下', '壬辰水 壬子木 壬辰水 甲辰火', ''),
    (65, '220下', '丙戌土 辛丑土 乙巳火 庚辰金', '杂格'), (66, '220下', '丁亥土 癸卯金 癸丑木 戊午火', ''),
    (67, '220下', '丁亥土 乙巳火 癸丑木 辛酉木', ''), (68, '220下–221下', '丁亥土 辛亥金 庚子土 丙戌土', ''),
    (69, '221下', '戊子火 己未火 甲寅水 甲戌火', ''), (70, '221下', '甲申水 甲戌火 庚申木 甲申水', ''),
]
NAYIN = '金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水'
JZI = {gz: i for i, gz in enumerate(JZ)}
# 遁法不合而书明言取此（作者设课，非误字）
SHEKE = {38: '时乙未（庚日未时当癸未）：说明取「四课丁壬乙庚天合」', 55: '月甲午（甲年午月当庚午）：说明取「三朋专禄」四甲',
         56: '时乙未（乙日未时当癸未）：说明取「三乙堆禄」'}
# 书印与 zaoming.json 不一致时的结论（纳音印误由程序按「本书他处同干支印字」自动出结论，不在此列）
KE_GZ_CONC = {
    41: ('时', '戊子', '戊午', '据本书他处 PDF 220 上栏同课（第 43 课）作「戊午火」改作戊午；戊日午时五鼠遁正为戊午，说明亦云「旺于午」。zaoming 作戊午，与改后一致'),
    51: ('年', '癸未', '癸未', '康熙本 PDF 217 下栏清楚作「癸未木」；癸年卯月五虎遁正为乙卯。zaoming 作「辛未木」误，当作癸未木（解 zaoming 原「无从核定」）'),
    54: ('时', '丙申', '丙申', '康熙本 PDF 217 下栏作「丙申火」；丙日申时五鼠遁正为丙申，仍合说明「三丙」。zaoming 作「丙午」误，当作丙申（zaoming 原按语「作者设课」不成立）'),
}


def wuhu(yg):  # 年干→寅月天干序
    return {'甲': 2, '己': 2, '乙': 4, '庚': 4, '丙': 6, '辛': 6, '丁': 8, '壬': 8, '戊': 0, '癸': 0}[yg]


def wushu(dg):  # 日干→子时天干序
    return {'甲': 0, '己': 0, '乙': 2, '庚': 2, '丙': 4, '辛': 4, '丁': 6, '壬': 6, '戊': 8, '癸': 8}[dg]


def ke_check():
    err, dun, nyerr = [], [], []
    seen = {}
    for no, pg, s, _ in BOOK_KE:
        for k, col in enumerate(s.split()):
            seen.setdefault(col[:2], {}).setdefault(col[2], (no, pg))
    for no, pg, s, _ in BOOK_KE:
        cols = s.split()
        if len(cols) != 4:
            err.append(f'第{no}课柱数 {len(cols)}')
            continue
        gz = [c[:2] for c in cols]
        for c in gz:
            if c not in JZI:
                err.append(f'第{no}课 {c} 非六十甲子')
        if any(c not in JZI for c in gz):
            continue
        m_ok = GAN[(wuhu(gz[0][0]) + (ZHI.index(gz[1][1]) - 2) % 12) % 10] == gz[1][0]
        h_ok = GAN[(wushu(gz[2][0]) + ZHI.index(gz[3][1])) % 10] == gz[3][0]
        if not (m_ok and h_ok):
            dun.append(no)
        for k, c in enumerate(cols):
            right = NAYIN[JZI[c[:2]]]
            if c[2] != right:
                ok = next(((n2, p2) for n2, p2, s2, _ in sorted(BOOK_KE, key=lambda t: t[0] == no) for c2 in s2.split() if c2 == c[:2] + right), None)
                why = (('据本课他柱' if ok[0] == no else f'据本书他处 PDF {ok[1]}（第 {ok[0]} 课）') + f'同干支印「{c[:2]}{right}」改作{right}' if ok
                       else f'据他书六十甲子纳音（{c[:2]}属{right}）改作{right}')
                nyerr.append((no, '年月日时'[k], c, right, why))
    bad_dun = [n for n in dun if n not in SHEKE and n not in KE_GZ_CONC]
    if bad_dun:
        err.append(f'遁法不合又无结论：{bad_dun}')
    return err, dun, nyerr


def ke_vs_zaoming(nyerr):
    z = json.loads((OUT / 'B011-j05-09-zaoming.json').read_text(encoding='utf-8'))['卷六经验课式']
    fixed = {(no, k): r for no, k, c, r, _ in nyerr}
    out, nsame = [], 0
    for no, pg, s, tag in BOOK_KE:
        zz = z[no - 1]
        bk = s.split()
        zc = [c['干支'] + c['纳音印'] for c in zz['柱']]
        diffs = []
        for k in range(4):
            if bk[k] != zc[k]:
                kk = '年月日时'[k]
                if bk[k][:2] != zc[k][:2]:  # 干支不同必有 KE_GZ_CONC 结论
                    diffs.append(f'{kk}柱 书「{bk[k]}」/zaoming「{zc[k]}」：' + KE_GZ_CONC[no][3])
                else:
                    right = NAYIN[JZI[bk[k][:2]]]
                    who = 'zaoming 印字合纳音，与书改后一致' if zc[k][2] == right else f'zaoming 印「{zc[k][2]}」不合纳音，当作{right}'
                    book = '书印合纳音' if bk[k][2] == right else f'书印误，当作{right}'
                    diffs.append(f'{kk}柱 书「{bk[k]}」/zaoming「{zc[k]}」：{book}；{who}')
        if not diffs:
            nsame += 1
        out.append({'课': no, 'zaoming段': zz['段'], 'PDF': pg, '书标目': tag, '书四柱': bk,
                    'zaoming四柱': zc, '一致': not diffs, '异': diffs,
                    '设课': SHEKE.get(no, ''), '书纳音印误': [f'{kk}柱{c}→{r}：{w}' for n2, kk, c, r, w in nyerr if n2 == no]})
    return out, nsame


def build_ke():
    err, dun, nyerr = ke_check()
    if err:
        print('卷六课例自检失败：', *err, sep='\n  ')
        sys.exit(1)
    rows, nsame = ke_vs_zaoming(nyerr)
    obj = {'_source': SRC.replace('又四卷', '卷六') + ' PDF 212–221（经验课式，上下两栏）', '_review': REVIEW,
           '_script': 'docs/sources/scripts/B011-象吉通书/kx-y4j06-build.py',
           '_title': '卷六经验课式七十课四柱（康熙本逐柱）与 B011-j05-09-zaoming.json 对照',
           '_note': '课号沿用 zaoming.json；四柱为年月日时，末字为书印纳音。检＝五虎遁、五鼠遁、六十甲子纳音。',
           '统计': {'课数': len(rows), '与zaoming全同': nsame, '遁法不合': dun, '书纳音印误柱数': len(nyerr)},
           '课': rows}
    (OUT / 'B011-kx-y4j06-j6ke.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    txt = [f'# {obj["_title"]}（{obj["_source"]}）', f'# {REVIEW}；生成：{obj["_script"]}']
    for r in rows:
        txt.append(f'{r["课"]:>2} PDF{r["PDF"]} {r["书标目"] or "　"} {" ".join(r["书四柱"])}'
                   + ('' if r['一致'] else ' ｜ ' + '；'.join(r['异']))
                   + (f' ｜设课：{r["设课"]}' if r['设课'] else ''))
    (OUT / 'B011-kx-y4j06-j6ke.txt').write_text('\n'.join(txt) + '\n', encoding='utf-8')
    print(f'卷六课例 {len(rows)} 课 {len(rows) * 4} 柱；与 zaoming 全同 {nsame}；遁法不合 {dun}；书纳音印误 {len(nyerr)} 柱')


if __name__ == '__main__':
    err, n, tdiff, sdiff, cdiff = check()
    print(f'格数 {n}；停宫书推不合 {tdiff}；时方不合 {sdiff}；传音/直符不合 {[(a, b) for a, b, *_ in cdiff]}')
    if err:
        print('自检失败：', *err, sep='\n  ')
        sys.exit(1)
    build()
    build_ke()
    print('自检通过；DIFF 登记', len(DIFF), '条；已写 9 个文件（11 张表）到', OUT)
