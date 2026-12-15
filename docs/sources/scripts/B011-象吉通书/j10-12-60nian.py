# B011 卷十一「六十年二十四山吉凶神定局」（上 20437–30090、中 1–54768）→ 机读＋自检。
# 先跑 j10-12-dump.py 生成去重读本；再：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/j10-12-60nian.py
# 输出：docs/sources/data/B011-j10-12-60nian-24shan.json/.txt（逐年：通天窍总论、二十四山吉神／凶神、龙运变运）
#       docs/sources/data/B011-j10-12-60nian-yuejia.json/.txt（逐年「开山立向修方月家紧要吉神／凶神定局」逐行十二月）
# 录入：脚本按段解析 OCR 读本；OCR 串行、脱行、山名误认按下方 FIX 表显式改（每条注依据）；表格行按行名切分，
#       不足十二格的行保留原格并标「不齐」。AI 录入整理；创始人 2026-12-06 授权默认审定。
# 自检：① 60 年齐、每年 24 山齐（缺的列明）；② 可推的山家神煞（太岁、三煞、坐煞向煞、岁破、年克山家、正阴府、天官符、地官符）
#       按推法复算与本书所列比对；③ 与 B013《鳌头通书》卷九同表逐山互核（繁转简后按条目算重合率）；
#       ④ 月家表可推行（月劫灾岁三煞、一六八九白、飞宫天官符／地官符、小儿煞）复算；其余行按「逐年不变／按年支／按年干」规律求众数，列出离群格。
import collections, difflib, importlib.util, json, re
from pathlib import Path

_s = importlib.util.spec_from_file_location('c', Path(__file__).with_name('j10-12-common.py'))
C = importlib.util.module_from_spec(_s)
_s.loader.exec_module(C)
GAN, ZHI, JZ, SH, MON = C.GAN, C.ZHI, C.JZ, C.SH, C.MON

R = C.rows('上', 20437, 30090) + C.rows('中', 1, 54768)

# ---------- 分年 ----------
starts = [(i, m.group(1)) for i, (_, _, _, x) in enumerate(R)
          if (m := re.match(r'^\(?\d*\)?\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])年[，,]\s*通天[窍窃]', x))]
assert [g for _, g in starts] == JZ, '六十年起首段不齐'

# ---------- 二十四山逐山 ----------
VAR = {'末': '未', '西': '酉', '戊': '戌', '五': '丑', 'T': '丁', '己': '巳', 'L卩': '甲', '屮': '申'}
HEAD = re.compile(r'(?<![克巡入坐穿盖开离向冬])(L卩|[' + SH + '末西戊五T己屮' + r'])山\s*[。\.O○0oC·・,，、（(]?\s*(?!变|退|空|官|罗|刀|家|方)')
# 显式校改：(年, 原文片段, 改作, 依据)
FIX = [
    ('甲子', '申山。进田、玉皇、天台', '甲山。进田、玉皇、天台', '寅、卯之间的「申山」为甲山误认：下文另有申山；条目同鳌头卷九甲子甲山'),
    ('己卯', '辰山。天定、太阴、六白', '艮山。天定、太阴、六白', '癸、寅之间只此一行，条目同鳌头卷九己卯艮山（正阴府、太岁）；丑山一行原 OCR 脱'),
    ('庚子', '申山。玉皇、迎财、传送、紫檀', '坤山。玉皇、迎财、传送、紫檀', '未、申之间两个「申山」，前一个为坤山误认；条目同鳌头卷九庚子坤山'),
    ('辛丑', '•克山、正阴府、六十年空亡、蚕室', '坤山。•克山、正阴府、六十年空亡、蚕室', '未山下多出一行凶神，同鳌头卷九辛丑坤山凶神；坤山名与吉神行脱'),
    ('辛丑', '福寿、支神退、白虎煞', '福寿。•支神退、白虎煞', '酉山行排在亥山后，吉凶两行连排；支神退、白虎煞为凶神'),
    ('壬子', '壬子。神后、太乙、太阳', '壬山。神后、太乙、太阳', '「壬子。」为「壬山。」误认（下行另有子山）'),
]
DROP = {('中', 49286), ('中', 49287), ('中', 49288), ('中', 49289)}  # 己未年寅山后重出的甲、卯两山，与本书辛酉年（中 51456–51459）逐字同，系错排入己未
GRADE = re.compile(r'^(大利方?|小利方?|利方|大利山|小利山|大吉方)$')
JUNK = {'辰水', '辰木', '火血力砧'}  # 龙运行尾字串入；「火血力砧」拆作火血、刀砧
SPLIT = re.compile(r'[、，,。；;\s]+')


def items(z):
    out = []
    for w in SPLIT.split(z.replace('♦', '').replace('’', '')):
        w = w.strip(' .O○o')
        if not w:
            continue
        if w == '火血力砧':
            out += ['火血', '刀砧']
        elif w not in JUNK:
            out.append(w)
    return out


Y = {}
for k, (i, g) in enumerate(starts):
    j = starts[k + 1][0] if k + 1 < len(starts) else len(R)
    seg = R[i:j]
    top, blk, longyun, tables = [seg[0][3]], [], [], []
    in24 = True
    for vol, n, t, x in seg[1:]:
        if (vol, n) in DROP:
            continue
        if 'T' in t:
            in24 = False
            tables.append((vol, n, x))
            continue
        if '月家紧要' in x or '修方月家' in x:
            in24 = False
            continue
        if not in24 or not x or re.search(r'吉凶神煞(定局)?$|^\(?\d+\)?\s*..年$', x):
            continue
        if re.search(r'变.{2}.运|纳音.{1,2}年月|^龙\s|^运\s|^日时|^.{1,3}[水木火土金]。?$', x) and not HEAD.match(x[:5]):
            longyun.append(x)
            continue
        blk.append((vol, n, x))
    text = ''.join(f'⟨{v}{n}⟩' + x for v, n, x in blk)
    for yy, a, b, _ in FIX:
        if yy == g:
            assert a in text, (g, a)
            text = text.replace(a, b, 1)
    parts = HEAD.split(text)
    pre = re.sub(r'⟨..?\d+⟩', '', parts[0]).strip(' •')
    if pre and not re.search(r'^[a-zA-Z\s一礁\d]*$', pre):
        top.append(pre)  # 通天窍总论跨段（罗天大退、九良星句）
    shan = {}
    for a in range(1, len(parts), 2):
        s = VAR.get(parts[a], parts[a])
        body = parts[a + 1]
        paras = [m for m in re.findall(r'⟨(.\d+)⟩', body)]
        body = re.sub(r'⟨.\d+⟩', '', body)
        ji, _, xi = body.partition('•')
        ji_i, xi_i = items(ji), items(xi.replace('•', '、'))
        grade = [w for w in ji_i + xi_i if GRADE.match(w)]
        rec = {'ji': [w for w in ji_i if not GRADE.match(w)], 'xiong': [w for w in xi_i if not GRADE.match(w)], 'grade': grade,
               'text': body.strip()}
        assert s not in shan, (g, s, '重出未处理')
        shan[s] = rec
    Y[g] = {'top': top, 'shan': {s: shan[s] for s in SH if s in shan}, 'missing': [s for s in SH if s not in shan],
            'longyun': longyun, 'para': f'{seg[0][0]}{seg[0][1]}–{R[j - 1][0]}{R[j - 1][1]}', 'tables': tables}

MISSING_NOTE = {
    '己卯': {'丑': 'OCR 脱丑山一行（吉凶两行）。鳌头卷九己卯丑山：吉 库珠、天罡、天福、天乙、丰龙、太阳、贪狼、左辅、华盖、生炁；凶 流财、五鬼、昇玄燥火、田官符、豹尾'},
    '丙戌': {'甲': 'OCR 脱甲山一行。鳌头卷九丙戌甲山：吉 进宝、金轮、五龙、天定、太阴、人道、利道、驿马临官；凶 年克山家、四大金星',
             '申': '坤、申两山只剩一行（标坤山）：吉神近鳌头坤山，凶神「克山、傍阴府、流财煞」同鳌头申山而与鳌头坤山（正阴府）不合，疑脱坤凶、申吉两行。无从核定（看过鳌头卷九丙戌坤、申山；本书无他处同表）'},
    '庚戌': {'丁': 'OCR 脱丁山一行。鳌头卷九庚戌丁山：吉 紫檀、天帝、水轮、驿马临官、财库；凶 向煞、傍阴府、浮天空、入山空、头白空、山家刀砧',
             '未': 'OCR 脱未山一行。鳌头卷九庚戌未山：吉 天帝、宝台、福德、人仓、天仓、阴贵人；凶 隐伏血刃、流财煞、田官符、天命杀、八座'},
    '丙辰': {'乙': 'OCR 脱乙山一行。鳌头卷九丙辰乙山：吉 青龙、传送、玉皇、泰龙、右弼、驿马临官、荣光；凶 傍阴府、皇天炙退、入山空、头白空、游年五鬼……',
             '辰': 'OCR 脱辰山一行。鳌头卷九丙辰辰山：吉 青龙、传送、玉皇、紫檀、泰龙、右弼；凶 克山、太岁、傍阴府、黄旛、昇玄燥火'},
    '己未': {'亥': 'OCR 脱亥山一行。鳌头卷九己未亥山：吉 迎财、胜光、紫檀、升龙、天魁、太阳、五龙、岁位合、房显；凶 克山、地官符、天禁朱雀'},
}
for g, y in Y.items():
    assert set(y['missing']) == set(MISSING_NOTE.get(g, {})), (g, y['missing'])

# ---------- 推法复算：开山凶神 ----------
SANHE = {'申子辰': '水', '寅午戌': '火', '亥卯未': '木', '巳酉丑': '金'}
JU = lambda z: next(k for k in SANHE if z in k)
SANSHA = {'申子辰': '巳午未', '寅午戌': '亥子丑', '亥卯未': '申酉戌', '巳酉丑': '寅卯辰'}
ZUOSHA = {'申子辰': ('丙丁', '壬癸'), '寅午戌': ('壬癸', '丙丁'), '亥卯未': ('庚辛', '甲乙'), '巳酉丑': ('甲乙', '庚辛')}
LINGUAN = {'申子辰': '亥', '寅午戌': '巳', '亥卯未': '寅', '巳酉丑': '申'}
KS = json.loads((C.ROOT / 'apps/huangli/server/data/B007-kaishan.json').read_text(encoding='utf-8'))['years']
GUA_SHAN = {'坎': '子', '离': '午', '震': '卯', '兑': '酉'}
has = lambda lst, *keys: any(any(k in w for k in keys) for w in lst)
CHECKS = {
    '太岁': lambda g: {g[1]},
    '三煞': lambda g: set(SANSHA[JU(g[1])]),
    '坐煞向煞': lambda g: set(''.join(ZUOSHA[JU(g[1])])),  # 本书总论「忌某某四向，名坐煞、向煞」，逐山多两名并列
    '岁破': lambda g: {ZHI[(ZHI.index(g[1]) + 6) % 12]},
    '克山': lambda g: {GUA_SHAN.get(c, c) for c in KS[g]['年克山家'] + KS[g]['冬至后年克山家']},  # 协纪年表；冬至后换运的金山并入
    '正阴府': lambda g: set(KS[g]['阴府太岁']) - set('坎离震兑') | {GUA_SHAN[c] for c in KS[g]['阴府太岁'] if c in GUA_SHAN},
    '天官符': lambda g: {LINGUAN[JU(g[1])]},
    '地官符': lambda g: {ZHI[(ZHI.index(g[1]) + 4) % 12]},
}
KEYS = {'太岁': ('太岁', '堆黄'), '三煞': ('三煞', '三杀', '劫煞', '灾煞', '岁煞', '岁杀'), '坐煞向煞': ('坐煞', '坐杀', '向煞', '向杀'),
        '岁破': ('岁破', '大耗'), '克山': ('克山',), '正阴府': ('正阴府', '正阴符'), '天官符': ('天官符', '天官府'), '地官符': ('地官符',)}
chk = {}
for name, f in CHECKS.items():
    hit = miss = extra = 0
    bad = []
    for g, y in Y.items():
        exp = f(g)
        lst = lambda r: [w for w in r['xiong'] + r['ji'] if not (name == '太岁' and w != '太岁' and not w.startswith('堆黄'))]
        got = {s for s, r in y['shan'].items() if has(lst(r), *KEYS[name]) and not has(r['xiong'], '无克')}
        if name in ('天官符', '地官符'):  # 只核地支山（干维山另有飞宫法）
            got &= set(ZHI)
        if name == '太岁':
            got &= set(ZHI)
        exp_present = exp & set(y['shan'])
        hit += len(exp_present & got)
        miss += len(exp_present - got)
        extra += len(got - exp)
        if exp_present - got or got - exp:
            bad.append(f'{g} 应{"".join(sorted(exp_present, key=SH.index))} 见{"".join(sorted(got, key=SH.index))}')
    chk[name] = {'合': hit, '缺': miss, '多': extra, '不合年份': bad}
    print(f'复算 {name}：合 {hit}，本书未列 {miss}，多列 {extra}')

# ---------- 与鳌头卷九互核 ----------
B13 = json.loads((C.DATA / 'B013-v9-60nian-24shan.json').read_text(encoding='utf-8'))['years']
NORM = [('杀', '煞'), ('符', '府'), ('剋', '克'), ('檀', '坛'), ('曜', '耀'), ('柜', '匮'), ('贵', '匮'), ('辅星', '左辅'), ('弼星', '右弼')]


def norm(w):
    w = C.t2s(w)
    for a, b in NORM:
        w = w.replace(a, b)
    return re.sub(r'[（(].*?[)）]', '', w)


sims, low = [], []
for g, y in Y.items():
    for s, r in y['shan'].items():
        b = B13[g]['shan'].get(s)
        if not b:
            continue
        A = {norm(w) for w in r['ji'] + r['xiong']}
        Bs = {norm(w) for w in b['ji'] + b['xiong']}
        sim = len(A & Bs) / max(1, len(A))
        r['鳌头重合'] = round(sim, 2)
        sims.append(sim)
        if sim < 0.4:
            low.append((g, s, round(sim, 2), '、'.join(r['ji']) + '｜' + '、'.join(r['xiong']), C.t2s('、'.join(b['ji']) + '｜' + '、'.join(b['xiong']))))
sims.sort()
xcheck = {'比对格数': len(sims), '本书条目见于鳌头同格的比例中位数': round(sims[len(sims) // 2], 2),
          '≥0.7 格数': sum(1 for x in sims if x >= 0.7), '<0.4 格数': len(low)}
print('鳌头互核', xcheck)

# ---------- 月家紧要吉凶神定局 ----------
LABELS = ['天尊星', '天帝星', '罗天星', '罗天进', '乙奇星', '丙奇星', '丁奇星', '一白星', '六白星', '八白星', '九紫星', '飞天德', '飞月德', '飞天赦',
          '飞解神', '壬德星', '癸德星', '飞天禄', '飞天马', '催官使', '阳贵人', '阴贵人', '天寿星', '天喜星', '天嗣星', '催官星', '进禄星', '天富星',
          '天财星', '天官符', '地官符', '罗天退', '小儿煞', '大月建', '正阴府', '傍阴府', '月克山', '打头火', '月游火', '飞独火', '顺血刃', '逆血刃',
          '月劫煞', '月灾煞', '月的煞', '山朱雀', '撞命煞', '报怨煞', '剑锋煞', '月入座', '月崩腾', '流财退', '丙独火', '丁独火', '巡山火', '灭门火', '祸凶日']
LFIX = {'天官府': '天官符', '弋天赦': '飞天赦', 'R解神': '飞解神', '飞天数': '飞天赦', '弓独火': '丙独火', '逆血刀': '逆血刃', '打火头': '打头火',
        '大尊星': '天尊星', '催马使': '催官使', '报命煞': '撞命煞', '月入腾': '月崩腾', '月崩座': '月入座', '小月煞': '小儿煞'}
VFIX = {'T': '丁', 'T-': '午', 'II.': '丑', '11.': '丑', '丿戈': '戌', '艸': '坤', '屮': '申', '西': '酉', '末': '未', '干': '午', '兌': '兑',
        '党': '兑', '.乾': '乾', '乾、': '乾', '中.': '中', '艮.': '艮', '.震': '震', '震*': '震', "'巽": '巽', '戌.': '戌', ',酉': '酉', '，酉': '酉',
        "'寅": '寅', '乙.': '乙', 'T巳': '丁巳', 'T卯': '丁卯', 'T亥': '丁亥', 'T酉': '丁酉', 'T丑': '丁丑', 'T未': '丁未', 'T末': '丁未', '己西': '己酉',
        '庚T-': '庚午', '戊T-': '戊午', '甲T': '甲丁', '壬屮': '壬申', '申戻': '申庚', '丿夬寅': '戌寅', '帅': '坤', '肿': '坤', '州': '坤'}
HDR = set(MON) | {'吉神', '凶神', '立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至', '乂夏', '里春', '夂至', '冬幸', '十_', 'JL', 'IL',
                  '1L', '丿L', 'lL', 'AL', ')L', '匕', 't', '十三山', '立春春分', '立夏夏至', '立秋秋分', '立冬冬至'}
ZHUO = re.compile(r'^(捉.*|.*帝星|财|煞|帝|星|后|敬|捉财帝星|捉煞帝星)$')
EIGHT = {'乙奇星', '丙奇星', '丁奇星'}
GZPAIR = {'灭门火', '祸凶日'}
MULTI = {'正阴府', '傍阴府', '月克山'}


def lab(tok):
    tok = tok.replace(' ', '')
    if tok in LABELS:
        return tok
    if tok in LFIX:
        return LFIX[tok]
    if len(tok) == 3 and re.search(r'[星神煞符火刃德马使府退建山座腾日]$', tok):
        m = difflib.get_close_matches(tok, LABELS, 1, 0.6)
        return m[0] if m else None
    return None


YJ = {}
oddrows = []
for g, y in Y.items():
    out, cur, kind = {'吉神': {}, '凶神': {}}, None, '吉神'
    zhuo = []
    for vol, n, x in y.pop('tables'):
        tok = x.replace(' ', '')
        if tok in ('吉神', '凶神'):
            kind = tok
            cur = None
            continue
        L_ = lab(tok)
        if L_:
            cur = [L_, [], f'{vol}{n}']
            # 同名行（OCR 重复）只收第一次
            if L_ not in out[kind]:
                out[kind][L_] = cur
            else:
                cur = [L_, [], f'{vol}{n}']
            continue
        if ZHUO.match(tok) and len(tok) <= 5 and not re.fullmatch(r'[' + GAN + ZHI + '乾坎艮震巽离坤兑中天]+', tok):
            cur = ['捉帝星', [], f'{vol}{n}']
            zhuo.append(cur)
            cur[1].append(tok)
            continue
        if not tok or tok in HDR or cur is None:
            continue
        cur[1].append(VFIX.get(tok, tok))
    rec = {}
    for kd in ('吉神', '凶神'):
        rec[kd] = {}
        for L_, vals, para in out[kd].values():
            want = 8 if L_ in EIGHT else 12
            if L_ in GZPAIR:
                vals = re.findall(r'[' + GAN + r'][' + ZHI + ']', ''.join(VFIX.get(v, v) for v in vals))
            st = '齐' if len(vals) == want else ('多行格' if L_ in MULTI else '不齐')
            if st == '不齐':
                oddrows.append(f'{g}{L_}（{len(vals)}格）')
            rec[kd][L_] = {'vals': vals, 'status': st, '段': para}
    rec['捉财捉煞帝星'] = {'raw': [t for z in zhuo for t in z[1]], 'status': '竖排行名逐字分行，原格存 raw（行名已识别，非疑误）', '段': zhuo[0][2] if zhuo else ''}
    YJ[g] = rec

# 可推行复算
FEI = ['中', '乾', '兑', '艮', '离', '坎', '坤', '震', '巽']


def zibai(g, star):
    c0 = {'子午卯酉': 8, '辰戌丑未': 5, '寅申巳亥': 2}[next(k for k in ('子午卯酉', '辰戌丑未', '寅申巳亥') if g[1] in k)]
    return [FEI[(star - ((c0 - m - 1) % 9 + 1)) % 9] for m in range(12)]


def feigong(g, target):
    return [FEI[((ZHI.index(target) - (m + 2)) % 12) % 9] for m in range(12)]


DERIVE = {
    '月劫煞': lambda g: list('亥申巳寅' * 3), '月灾煞': lambda g: list('子酉午卯' * 3), '月的煞': lambda g: list('丑戌未辰' * 3),
    '一白星': lambda g: zibai(g, 1), '六白星': lambda g: zibai(g, 6), '八白星': lambda g: zibai(g, 8), '九紫星': lambda g: zibai(g, 9),
    '天官符': lambda g: feigong(g, LINGUAN[JU(g[1])]), '地官符': lambda g: feigong(g, ZHI[(ZHI.index(g[1]) + 4) % 12]),
    '小儿煞': lambda g: [FEI[((0 if ZHI.index(g[1]) % 2 == 0 else 4) + m) % 9] for m in range(12)],
}
dchk = {}
for name, f in DERIVE.items():
    ok = tot = 0
    bad = []
    for g in JZ:
        r = YJ[g]['凶神'].get(name) or YJ[g]['吉神'].get(name)
        if not r or r['status'] != '齐':
            continue
        exp = f(g)
        for m in range(12):
            tot += 1
            if r['vals'][m] == exp[m]:
                ok += 1
            else:
                bad.append(f'{g}{MON[m]}月 印{r["vals"][m]} 推{exp[m]}')
    dchk[name] = {'格': tot, '合': ok, '不合': bad}
    print(f'月家复算 {name}：{ok}/{tot}')

# 其余行：按规律求众数（逐年不变／按年支／按年干），列离群格
pattern = {}
for kd in ('吉神', '凶神'):
    for L_ in LABELS:
        best = None
        for gname, key in (('逐年不变', lambda g: ''), ('按年支', lambda g: g[1]), ('按年干', lambda g: g[0]), ('按年干支', lambda g: g)):
            groups = collections.defaultdict(list)
            for g in JZ:
                r = YJ[g][kd].get(L_)
                if r and r['status'] == '齐':
                    groups[key(g)].append((g, tuple(r['vals'])))
            if not groups or gname == '按年干支':
                continue
            agree = dev = 0
            devs = []
            for k, lst in groups.items():
                if len(lst) < 2:
                    continue
                mode = collections.Counter(v for _, v in lst).most_common(1)[0][0]
                for g, v in lst:
                    d = [MON[m] for m in range(len(v)) if m < len(mode) and v[m] != mode[m]]
                    agree += len(v) - len(d)
                    dev += len(d)
                    if d:
                        devs.append(f'{g}{"/".join(d)}月')
            if agree + dev and dev / (agree + dev) < 0.1:
                best = (gname, agree, dev, devs)
                break
        if best:
            pattern[f'{kd}:{L_}'] = {'规律': best[0], '合格数': best[1], '离群格数': best[2], '离群': best[3]}
print('规律行', len(pattern), '不齐行', len(oddrows))

# ---------- 输出 ----------
obj = {'_source': C.SRC + '；卷十一「六十年二十四山吉凶神定局」上 20437–30090、中 1–54768', '_review': C.REVIEW,
       '_script': 'docs/sources/scripts/B011-象吉通书/j10-12-60nian.py',
       '_note': 'shan.<山>：ji 吉神、xiong 凶神（原书「•」后）、grade 利方等级、text 原段（OCR 读本）、鳌头重合＝本格条目见于 B013 卷九同年同山的比例；'
                'top 逐年总论（通天窍、坐煞向煞、大利、造主、罗天大退、九良星）；longyun 逐年龙运变运句；missing 原 OCR 缺行及鳌头对应条目。',
       'fix': [{'年': a, '原': b, '改': c, '依据': d} for a, b, c, d in FIX] + [{'年': '己未', '原': '中 49286–49289 甲、卯两山重出', '改': '删',
                                                                          '依据': '与辛酉年中 51456–51459 逐字同，错排'}],
       'missing': MISSING_NOTE, 'selfcheck': chk, 'xcheck_B013': {**xcheck, '低重合格': low}, 'years': Y}
L = [f'# B011 卷十一 六十年二十四山吉凶神（{obj["_source"]}）', f'# {C.REVIEW}；机读版 B011-j10-12-60nian-24shan.json；脚本 {obj["_script"]}', '']
for g, y in Y.items():
    L.append(f'## {g}年（段 {y["para"]}）')
    L += ['  总论：' + t for t in y['top']]
    for s, r in y['shan'].items():
        L.append(f'  {s}山  吉：{"、".join(r["ji"])}　凶：{"、".join(r["xiong"])}' + (f'　〔{"、".join(r["grade"])}〕' if r['grade'] else ''))
    for s in y['missing']:
        L.append(f'  {s}山  （缺）{MISSING_NOTE[g][s]}')
    L += ['  龙运：' + t for t in y['longyun']]
C.dump('B011-j10-12-60nian-24shan', obj, L)

obj2 = {'_source': C.SRC + '；卷十一 逐年「开山立向修方月家紧要吉神定局」「…凶神定局」', '_review': C.REVIEW,
        '_script': 'docs/sources/scripts/B011-象吉通书/j10-12-60nian.py',
        '_note': '每年 吉神/凶神 两表，行名→vals（正月至十二月；乙丙丁奇星为立春…冬至八节）。status：齐／不齐（OCR 丢格或串格，vals 为残存格）／多行格（阴府、月克山每月两三字分行，照存）。'
                 '「捉财捉煞帝星」行名竖排逐字分行，原格存在 raw。值为九宫（中乾兑…）、二十四山或干支；OCR 改字见 VFIX。',
        'selfcheck': {'推法复算': dchk, '规律众数': pattern, '不齐行': oddrows}, 'years': YJ}
L = [f'# B011 卷十一 六十年月家紧要吉凶神定局', f'# {C.REVIEW}；机读版 B011-j10-12-60nian-yuejia.json；脚本 {obj2["_script"]}', '']
for g, r in YJ.items():
    L.append(f'## {g}年')
    for kd in ('吉神', '凶神'):
        for L_, v in r[kd].items():
            L.append(f'  {kd} {L_}：{" ".join(v["vals"])}' + ('' if v['status'] == '齐' else f'　〔{v["status"]}〕'))
    L.append('  捉财捉煞帝星（原格）：' + ' '.join(r['捉财捉煞帝星']['raw']))
C.dump('B011-j10-12-60nian-yuejia', obj2, L)
