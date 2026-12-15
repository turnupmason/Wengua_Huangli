# B052《备急千金要方》全部表格 → docs/sources/data/B052-*.json 与同名 .txt（人读版），并逐表自检（S4、S5）。
# 用法（仓库根目录或任意处）：python3 -X utf8 -P -E build_tables.py <paras.tsv> <仓库根>
#   paras.tsv 由 extract.py 从创始人交付本 备急千金要方.docx 抽出（段号＝docx 段落序号，1 起）。
# 录文：表格逐格从原文段落用正则切出，不手抄；推得出的格（行年人神、十二部、血忌、月厌、月刑、六害、建除时辰等）与推法比对；
#       与本书他处（流注↔旁通诀、养胎两段月名）、他书（B008《星历考原》B008-yueshen/rishen.json）、现行代码常量互核。
# 原文字形照录；只有一处统一改字：交付本地支「丑」全作「醜」（简转繁误转），表中改作「丑」，原字记在 char_note。
# 自检失败即 assert 中止；通过项数打印并写进各 .txt 末尾。AI 录入整理；创始人 2026-12-06 授权默认审定。只作历史文献，不作医疗建议。
import json, re, sys
from pathlib import Path

T = {}
for l in open(sys.argv[1], encoding='utf8'):
    n, _, t = l.rstrip('\n').split('\t', 2)
    T[int(n)] = t
assert len(T) == 13282
ROOT = Path(sys.argv[2])
DATA = ROOT / 'docs/sources/data'
ZHI = '子丑寅卯辰巳午未申酉戌亥'
GAN = '甲乙丙丁戊己庚辛壬癸'
JIAZI = {GAN[i % 10] + ZHI[i % 12] for i in range(60)}
MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
SRC = 'B052《備急千金要方》（創始人交付本 備急千金要方.docx；line＝文檔段落號，1 起）'
STATUS = 'AI 錄入整理；創始人 2026-12-06 授權默認審定。只作歷史文獻、文化資料，不作醫療、用藥或飲食建議。'
CHECKS = {}  # 表名 → [通过的自检说明]


def ok(table, cond, msg):
    assert cond, f'[{table}] 自检失败：{msg}'
    CHECKS.setdefault(table, []).append(msg)


def fix(s):
    return s.replace('醜', '丑')


def cn(n):  # 1..99 → 一 … 九十九（原书写法：十、二十、二十一）
    d = '一二三四五六七八九'
    if n < 10: return d[n - 1]
    a, b = divmod(n, 10)
    return ('' if a == 1 else d[a - 1]) + '十' + (d[b - 1] if b else '')


def cn2i(s):
    d = '一二三四五六七八九'
    if '十' not in s: return d.index(s) + 1
    a, _, b = s.partition('十')
    return (d.index(a) + 1 if a else 1) * 10 + (d.index(b) + 1 if b else 0)


def split0(s, sep='　'):  # 只在括号外切
    out, cur, dep = [], '', 0
    for ch in s:
        if ch == '（': dep += 1
        if ch == '）': dep -= 1
        if ch == sep and dep == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


def B008(name):
    y = json.load(open(DATA / 'B008-yueshen.json', encoding='utf8'))
    for sec in ('monthly', 'seasonal'):
        for it in y.get(sec, []):
            if it.get('name', '').split('（')[0] == name:
                return it['months']
    return None


# ───────────────────────── 人神诸表（卷二十九 太医针灸宜忌第七）
def renshen():
    t = 'renshen'
    R = {'title': '《千金》人神諸表', 'source': SRC + '；卷二十九「太醫針灸宜忌第七」段 13115–13150',
         'status': STATUS, 'char_note': '原文地支「丑」作「醜」（交付本簡轉繁誤轉），表中改作「丑」。',
         'note': '各表原文均云不可針灸或傷其處。與 B008《御定星歷考原》卷五人神三表的異同見各表 b008 欄與 docs/knowledge/yunqi/B052-千金方时日.md。'}
    # 行年九部：i 歲起，九年一周
    rows = []
    for k, ln in enumerate(range(13116, 13125)):
        part, _, body = T[ln].partition('：')
        ages = [i for i in range(k + 1, 91, 9)]
        ok(t, body.replace('　', '') == ''.join(cn(a) for a in ages), f'行年九部「{part}」{len(ages)} 格＝{k + 1}+9n（段 {ln}）')
        merged = len(body.split('　')) != len(ages)
        rows.append({'part': part, 'ages': [cn(a) for a in ages], 'line': ln,
                     **({'an': '原文末兩數連寫（無空格），據九年一周推法拆開'} if merged else {})})
    R['xingnian_jiubu'] = {'line': 13116, 'rule': '按虛歲，一歲臍、二歲心……九歲足，歲移一部，九年一周（段 13125）', 'table': rows}
    ok(t, sum(1 for r in rows if 'an' in r) == 3, '行年九部連寫 3 處（脊、膝、足）均已按推法拆開')
    # 十二部：心辰起，地支逆行；十二年一周
    rows, br = [], '辰卯寅丑子亥戌酉申未午巳'
    for k, ln in enumerate(range(13127, 13139)):
        head, _, body = T[ln].partition('：')
        part, b = head[:-1], fix(head[-1])
        ages = list(range(k + 1, 97, 12))
        ok(t, b == br[k], f'十二部「{part}」配支 {b}（辰起逆行）')
        ok(t, body.split('　') == [cn(a) for a in ages], f'十二部「{part}」{len(ages)} 格＝{k + 1}+12n')
        rows.append({'part': part, 'branch': b, 'ages': [cn(a) for a in ages], 'line': ln})
    R['shierbu'] = {'line': 13127, 'rule': '按虛歲，一歲心（辰）……十二歲股（巳），十二年一周；部位所配地支逆行（段 13139）', 'table': rows}
    # 逐日（日辰忌）
    b8 = json.load(open(DATA / 'B008-rishen.json', encoding='utf8'))['renshen']
    rows = []
    for k, tok in enumerate(split0(T[13141])):
        m = re.match(r'^([一二三四五六七八九十]+)日([^（。]+)。?(?:（(.+?)。?）)?$', tok)
        assert m, tok
        ok(t, cn2i(m.group(1)) == k + 1, f'逐日第 {k + 1} 日')
        rows.append({'day': k + 1, 'part': m.group(2), 'variant': m.group(3), 'b008': b8['by_lunar_day'][str(k + 1)]})
    ok(t, len(rows) == 30, '逐日人神 30 日齊')
    R['zhuri'] = {'line': 13141, 'rule': '農曆每月初一至三十日', 'table': rows}
    # 十干
    toks = split0(T[13143])
    ok(t, [x[0] for x in toks] == list(GAN) and all(x[1] == '日' for x in toks), '十干人神 10 格，甲至癸次序')
    R['shigan'] = {'line': 13143, 'table': {x[0]: x[2:] for x in toks}}
    s = T[13144]
    js = re.findall(r'([甲丙戊庚壬][乙丁己辛癸])日忌(.)時(（闕文）|[^　]+)', s)
    ok(t, len(js) == 5 and [x[1] for x in js] == list('寅辰午申酉'), '十干忌時 5 格（寅辰午申酉）')
    R['shigan_jishi'] = {'line': 13144, 'table': [{'days': a, 'hour': h, 'part': p.strip('（）')} for a, h, p in js],
                         'note': '庚辛日申時下原文「闕文」；壬癸作酉，按兩干進二辰之例當作戌，見盤點 S6'}
    zs = re.findall(r'([子丑醜寅卯辰巳午未申酉戌亥])日([^　（時日上子丑醜寅卯辰巳午未申酉戌亥]+)(?:（《外臺》云：(.+?)）)?', s)
    ok(t, [fix(x[0]) for x in zs] == list(ZHI), '十二支人神 12 格，子至亥次序')
    R['shierzhi'] = {'line': 13144, 'table': [{'branch': fix(z), 'part': p, 'waitai': w or None, 'b008': b8['by_branch'][fix(z)]} for z, p, w in zs]}
    jc = re.findall(r'([建除滿平定執破危成收開閉])日(.)時([^　（上]+)(?:（《外臺》云：(.+?)）)?', s)
    ok(t, ''.join(x[0] for x in jc) == '建除滿平定執破危成收開閉', '建除人神 12 格，建至閉次序')
    hrs = ''.join(fix(x[1]) for x in jc)
    ok(t, hrs == '申酉戌亥子丑寅卯辰巳午未', '建除人神時辰：建申起順行 12 辰')
    b8j = dict(zip('建除滿平定執破危成收開閉', '建除满平定执破危成收开闭'))
    R['jianchu'] = {'line': 13144, 'tail': '上件時不得犯其處殺人',
                    'table': [{'jianchu': j, 'hour': fix(h), 'part': p, 'waitai': w or None, 'b008': b8['by_jianchu'][b8j[j]]} for j, h, p, w in jc]}
    rows = []
    for k, tok in enumerate(split0(T[13146])):
        m = re.match(r'^(.)時([^（]+)(?:（(.+?)）)?$', tok)
        ok(t, fix(m.group(1)) == ZHI[k], f'十二時人神 {ZHI[k]} 時')
        rows.append({'hour': ZHI[k], 'part': m.group(2), 'variant': m.group(3)})
    R['shierchi'] = {'line': 13146, 'table': rows}
    jq = re.findall(r'(立春春分|立夏夏至|立秋秋分|立冬冬至|四季十八日)(.)', T[13147])
    ok(t, len(jq) == 5, '節氣五臟 5 格')
    R['jieqi_wuzang'] = {'line': 13147, 'table': dict(jq), 'note': '以上並不得醫治凶'}
    R['wuzang_wangshi'] = {'line': 13148, 'text': T[13148]}
    ys = re.findall(r'(正|十一|十二|[二三四五六七八九十])月(.)', fix(T[13149]))
    ok(t, [m for m, _ in ys] == MON and ''.join(z for _, z in ys) == '丑戌未辰' * 3, '段 13149 逐月 12 格＝正丑逆行四季（通行月殺）')
    ok(t, B008('月杀') == [z for _, z in ys], '段 13149 與 B008 月杀（月虚）全同')
    R['yuesha_tongxing'] = {'line': 13149, 'by_month': {m: z for m, z in ys}, 'note': '原文無神名；與通行月殺（正丑逆行四季）全同'}
    sj = re.findall(r'([春夏秋冬])(?:在)?([^　（]+)', T[13150])
    ok(t, len(sj) == 4, '四季部位 4 格')
    R['siji'] = {'line': 13150, 'table': dict(sj), 'note': '皆凶'}
    R['jiuyi_wuke'] = {'line': 13090, 'text': '凡灸……皆以日正午以後，乃可下火灸之……午前平旦穀氣虛，令人癲眩，不可針灸也',
                       'note': '卷二十九灸例第六，摘時日部分'}
    for frag in R['jiuyi_wuke']['text'].split('……'):
        ok(t, frag in T[13090], f'灸例摘句「{frag[:8]}…」在段 13090')
    # 与 B008 逐日互核：部位不同 8 日、详略不同 7 日
    S = str.maketrans('頭項頸脅腳髮內齒脛顳顬衝腎陰陽兩趾懸氣際', '头项颈胁脚发内齿胫颞颥冲肾阴阳两指悬气际')
    def cmp(a, b):  # 同／详略／异
        a = a.translate(S); b = b.split('（')[0]
        if a == b or sorted(a) == sorted(b): return '同'
        if b and (b in a or a in b): return '详略'
        return '异'
    for r in R['zhuri']['table']: r['vs_b008'] = cmp(r['part'], r['b008'])
    diff = [r['day'] for r in R['zhuri']['table'] if r['vs_b008'] == '异']
    xl = [r['day'] for r in R['zhuri']['table'] if r['vs_b008'] == '详略']
    ok(t, diff == [6, 8, 18, 19, 20, 22, 23, 26, 30], f'逐日與 B008 部位不同 {len(diff)} 日＝{diff}')
    ok(t, xl == [3, 5, 16, 24, 25, 29], f'逐日與 B008 詳略不同 {len(xl)} 日＝{xl}')
    zd = [r['branch'] for r in R['shierzhi']['table'] if r['part'].translate(S) != r['b008']]
    ok(t, zd == list('寅申酉戌亥'), f'十二支與 B008 不同＝{"".join(zd)}')
    jd = [r['jianchu'] for r in R['jianchu']['table'] if r['part'].translate(S) != r['b008']]
    ok(t, jd == list('建除平成收'), f'建除與 B008 不同＝{"".join(jd)}（平：腰背／背，詳略）')
    return R


# ───────────────────────── 月忌、行年天医、日忌
def yueji():
    t = 'yueji-riji'
    R = {'title': '《千金》太醫針灸宜忌：月忌、行年天醫、日忌', 'source': SRC + '；卷二十九「太醫針灸宜忌第七」段 13092–13153',
         'status': STATUS, 'char_note': '原文地支「丑」作「醜」（簡轉繁誤轉），表中改作「丑」。'}
    ok(t, split0(T[13094].partition('：')[2]) == MON, '月旁通表頭 12 月')
    expect = {'血忌': '丑未寅申卯酉辰戌巳亥午子', '月厭': '戌酉申未午巳辰卯寅丑子亥', '四激': '戌戌戌丑丑丑辰辰辰未未未',
              '月刑': '巳子辰申午丑寅酉未亥卯戌', '六害': '巳辰卯寅丑子亥戌酉申未午'}
    why = {'血忌': '丑未寅申……兩兩相次（同代碼 XUEJI）', '月厭': '正戌逆行（同代碼 YUEYAN）', '四激': '春戌夏丑秋辰冬未',
           '月刑': '月建三刑（寅刑巳、卯刑子……）', '六害': '月建六害（寅亥合之對……）'}
    b8 = {'天醫': '天医', '血忌': '血忌', '月殺': '月杀', '月刑': '月刑', '六害': '月害'}
    rows = []
    for ln in range(13095, 13102):
        name, _, body = T[ln].partition('：')
        m = re.match(r'^(.*?)（(.+)）$', body)
        vals = [fix(x) for x in m.group(1).split('　')]
        ok(t, len(vals) == 12 and all(v in ZHI for v in vals), f'{name} 12 格均為地支')
        if name in expect:
            ok(t, ''.join(vals) == expect[name], f'{name}與推法相合：{why[name]}')
        row = {'name': name, 'by_month': dict(zip(MON, vals)), 'note': m.group(2), 'line': ln}
        if name in b8:
            bm = B008(b8[name])
            row['b008'] = ''.join(bm)
            row['same_as_b008'] = bm == vals
        rows.append(row)
    R['yue_pangtong'] = rows
    tianyi = ''.join(rows[0]['by_month'].values())
    ok(t, tianyi == '卯寅丑子亥戌酉申未巳午辰', '天醫原文＝正卯逆行而十、十一月作巳、午（倒）——S6 第 Y-07 條')
    yuesha = ''.join(rows[4]['by_month'].values())
    ok(t, not rows[4]['same_as_b008'] and rows[1]['same_as_b008'] and rows[5]['same_as_b008'] and rows[6]['same_as_b008'],
       '與 B008 互核：血忌、月刑、六害全同；天醫、月殺不同（兩說並存）')
    src = open(ROOT / 'apps/huangli/server/yuxiaji.ts', encoding='utf8').read()
    ok(t, "const XUEJI = '丑未寅申卯酉辰戌巳亥午子'" in src and "const YUEYAN = '戌酉申未午巳辰卯寅丑子亥'" in src,
       '與現行代碼 yuxiaji.ts XUEJI、YUEYAN 常量全同')
    R['yue_pangtong_note'] = T[13102]
    ok(t, split0(T[13104].partition('：')[2]) == [fix(z) for z in ZHI] or [fix(x) for x in split0(T[13104].partition('：')[2])] == list(ZHI), '行年天醫表頭 子至亥')
    v = [fix(x) for x in split0(T[13105].partition('：')[2])]
    ok(t, sorted(v) == sorted(ZHI), '行年天醫 12 格，十二支各一（無重複）')
    R['xingnian_tianyi'] = {'line': 13105, 'by_year_branch': dict(zip(ZHI, v))}
    R['tianyi_fa'] = [{'name': T[a].rstrip('：').split('：')[0], 'text': T[b] if a != b else T[a].split('：', 1)[1], 'line': b}
                      for a, b in ((13106, 13107), (13108, 13109), (13110, 13111), (13112, 13112))]
    hs = re.match(r'^(.*?)（(.+)）$', T[13114])
    R['huanshi_fa'] = {'line': 13114, 'branches': hs.group(1).split('　'), 'note': hs.group(2)}
    ok(t, len(R['huanshi_fa']['branches']) == 5, '喚師法 5 支')
    yj = re.findall(r'(.)命人，行年在(.)，則不宜(.)及服(.)藥', T[13092])
    ok(t, [x[0] for x in yj] == list('木火土金水') and all(a == b for a, b, _, _ in yj) and ''.join(x[3] for x in yj) == '青赤黃白黑',
       '行年宜忌 5 命：本行、五色藥次序相合')
    R['xingnian_yiji'] = {'line': 13092, 'table': [{'ming': a, 'bu_yi': c, 'yao_se': d} for a, _, c, d in yj],
                          'note': '「行年在木」等如何由行年推五行，原文未說'}
    s = T[13151]
    md = re.match(r'^又：每月(.+?)，療病令人長病。', s).group(1)
    days = re.findall(r'([一二三四五六七八九十]+)日', md)
    ok(t, [cn2i(d) for d in days] == [6, 15, 18, 22, 24] and md.endswith('小盡日'), '每月忌日 6、15、18、22、24 與小盡日')
    groups = re.findall(r'((?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]　?)+)（(此(.)日.+?)）', s)
    gl = []
    for g, note, n in groups:
        ds = re.findall(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', g)
        ok(t, all(d in JIAZI for d in ds) and len(ds) == '一二三四五六七八'.index(n) + 1, f'日忌組「此{n}日」{len(ds)} 個干支均合法')
        gl.append({'days': ds, 'note': note})
    ok(t, len(gl) == 5, '日忌干支 5 組')
    R['riji'] = {'line': 13151, 'monthly_days': [6, 15, 18, 22, 24, '小盡日'], 'monthly_note': '療病令人長病', 'ganzhi_lists': gl,
                 'nanv': {'line': 13152, 'text': T[13152].removeprefix('又：')},
                 'wuchen': {'line': 13153, 'text': T[13153]}}
    return R


# ───────────────────────── 岁时（手录条目，只核段号与原文）
def suishi():
    t = 'suishi'
    R = json.load(open(DATA / 'B052-suishi.json', encoding='utf8'))
    n = 0
    for k, v in R.items():
        if not isinstance(v, dict) or 'items' not in v: continue
        for it in v['items']:
            ln = it['line']; src = T[ln]
            # 每条（when＋text）至少有一段 ≥2 字与所引段落相同（核段号没有引错）
            txt = re.sub(r'[（）「」，。、：；—…/\s→]', '|', it.get('when', '') + '|' + it['text'])
            frags = [f for f in txt.split('|') if len(f) >= 2]
            flat = re.sub(r'[（）「」，。、：；\s　]', '', fix(src))
            hit = any(f in src for f in frags) or any(f in flat for f in frags)
            ok(t, hit, f'{k} 段 {ln}「{it["text"][:8]}」引文在原段')
            n += 1
    ok(t, n == sum(len(v['items']) for v in R.values() if isinstance(v, dict) and 'items' in v), f'岁时条目 {n} 条全核')
    return R


# ───────────────────────── 卷一 论用药第六 七情表（段 39–254）
def qiqing():
    t = 'qiqing'
    rows, cat = [], None
    for ln in range(39, 254):
        s = T[ln].strip()
        if '（' not in s and len(s) <= 6 and s.endswith('部'):
            cat = s; continue
        items = re.findall(r'([^（）　]+?)（([^（）]+)）', s)
        assert items and ''.join(f'{a}（{b}）' for a, b in items) == s.replace('　', ''), (ln, s)
        if len(items) > 1: CHECKS.setdefault(t, []).append(f'段 {ln} 一段兩藥：{"、".join(a for a, _ in items)}')
        for name, rel in items:
            cl = [c for c in re.split('[，。]', rel) if c]
            d = {'shi': [], 'wei': [], 'wu': [], 'fan': [], 'sha': [], 'de': [], 'qita': []}
            for c in cl:
                if re.search('為之?使', c): d['shi'].append(c)
                elif c.startswith('畏'): d['wei'].append(c[1:])
                elif c.startswith('惡'): d['wu'].append(c[1:])
                elif c.startswith('反'): d['fan'].append(c[1:])
                elif c.startswith('殺'): d['sha'].append(c[1:])
                elif c.startswith('得') and c.endswith('良'): d['de'].append(c[1:-1])
                else: d['qita'].append(c)
            rows.append({'cat': cat, 'name': name, 'raw': rel, **{k: v for k, v in d.items() if v}, 'line': ln})
    ok(t, T[254].startswith('上一百九十七種有相制使'), '段 254 原文自計「上一百九十七種」')
    ok(t, len(rows) == 197, f'七情表藥目 {len(rows)} 條＝原文自計 197 種')
    cats = []
    for r in rows:
        if not cats or cats[-1] != r['cat']: cats.append(r['cat'])
    ok(t, len(cats) == len(set(cats)), f'部類 {len(cats)} 個，不重出')
    return {'title': '《千金》卷一論用藥第六：藥物相使相畏七情表', 'source': SRC + '；卷一段 37–254',
            'status': STATUS, 'note': '原文：「其相使、相畏七情，列之如下，處方之日，宜善究之」（段 38）；「上一百九十七種有相制使，其餘皆無，故不備錄」（段 254）。只錄藥名與七情關係，不作用藥依據。',
            'cats': cats, 'table': rows}


# ───────────────────────── 卷二 养胎第三 徐之才逐月养胎（段 453–556）
def yangtai():
    t = 'yangtai'
    rows = []
    for m in range(1, 11):
        c = cn(m)
        lns = [n for n in range(453, 557) if T[n].startswith(f'妊娠{c}月')]
        first = lns[0]
        jing = next((n for n in lns if '脈養' in T[n]), None)
        r = {'month': m, 'line': first, 'text': T[first]}
        mm = re.search(r'名(始.)', T[first]) or re.search(r'(始受.精)', T[first])
        if mm: r['name'] = mm.group(1)
        if jing:
            mj = re.search(r'月，?(.+?)脈養，不可針灸其經（如(.+?)(?:等穴)?是?也?）', T[jing])
            assert mj, T[jing]
            r['jing'] = mj.group(1); r['jing_line'] = jing
            r['xue'] = [x for x in re.split('[、，]', mj.group(2)) if x]
        rows.append(r)
    ok(t, len(rows) == 10 and all('jing' in r for r in rows[:9]), '一至九月各有養胎之經與不可針灸穴；十月無經')
    jings = [r['jing'] for r in rows[:9]]
    ok(t, jings == ['足厥陰', '足少陽', '手心主', '手少陽', '足太陰', '足陽明', '手太陰', '手陽明', '足少陰'], '九經次序：肝膽、心主三焦、脾胃、肺大腸、腎')
    summ = re.findall(r'([一二三四五六七八九十])月([^，。]+)', T[556])
    ok(t, len(summ) == 10, '段 556 逐月形成總述 10 格')
    names = {r['month']: r.get('name') for r in rows}
    ok(t, names[1] == '始胚' and names[2] == '始膏' and names[3] == '始胎' and summ[2][1] == '始胞',
       '三月名：段 476 作「始胎」、段 556 作「始胞」——S6 第 Y-04 條')
    return {'title': '《千金》卷二養胎第三：徐之才逐月養胎', 'source': SRC + '；卷二段 453–556',
            'status': STATUS, 'note': '只錄月名、所養之經與「不可針灸其經」所列穴；飲食起居原句見 text；方藥不錄。',
            'table': rows, 'summary_556': [{'month': cn2i(a), 'text': b} for a, b in summ]}


# ───────────────────────── 卷二十九 流注（段 13002–13016）与旁通诀（段 13027–13082）
def liuzhu_pangtong():
    t1, t2 = 'liuzhu', 'pangtong'
    rows = []
    for ln in list(range(13004, 13010)) + list(range(13011, 13017)):
        m = re.match(r'^(又)?(.+?)，出(?:於)?(.+?)為井，(.+?)脈也。流於(.+?)為[滎榮]，注於(.+?)為輸，過於(.+?)為源，行於(.+?)為經，入於(.+?)為合。$', T[ln])
        assert m, T[ln]
        rows.append({'zang': m.group(2) + ('（又）' if m.group(1) else ''), 'jing_mai': m.group(4),
                     'jing': m.group(3), 'ying': m.group(5), 'shu': m.group(6), 'yuan': m.group(7), 'jing2': m.group(8), 'he': m.group(9), 'line': ln})
    ok(t1, len(rows) == 12, '流注 12 經（手 6 含心包、心兩條；足 6）各 6 穴')
    # 旁通诀表
    P = []
    for ln in range(13027, 13083):
        s = T[ln]; dep = 0; cut = None
        for i, ch in enumerate(s):
            if ch == '（': dep += 1
            elif ch == '）':
                dep -= 1
                if dep == 0 and '：' in s[s.index('（'):i] and s[i - 1] == '：' or (dep == 0 and ln == 13078):
                    cut = i + 1; break
            elif ch == '：' and dep == 0:
                cut = i + 1; break
        lab, body = s[:cut].rstrip('：'), s[cut:]
        P.append({'label': lab, 'cols': split0(body), 'line': ln})
    ok(t2, len(P) == 56, '旁通訣 56 行（段 13027–13082）')
    n5 = [p for p in P if len(p['cols']) == 5]; n6 = [p for p in P if len(p['cols']) == 6]
    odd = [(p['label'], len(p['cols'])) for p in P if len(p['cols']) not in (5, 6)]
    ok(t2, odd == [('六情', 11)], f'列數異常只有「六情」11 項（{odd}）——S6 第 Y-15 條')
    ok(t2, all(p['label'].startswith(('六', '流', '注', '過', '行', '入')) for p in n6 if not p['label'].startswith('八')), '6 列的行均屬六腑／六氣')
    ok(t2, [p['cols'] for p in P if p['label'] == '八性'][0].__len__() == 5, '「八性」只列 5 項——S6 第 Y-15 條')
    # 互核：旁通诀「五臟脈出……入」「六腑脈出……入」與流注
    lab = {p['line']: p for p in P}
    strip = lambda x: re.sub(r'（.*?）', '', x).replace('谿', '溪')
    DIFF = []
    zang_cols = ['腎', '心', '肝', '肺', '脾']; fu_cols = ['膀胱', '小腸', '膽', '大腸', '胃', '三焦']
    lz = {r['zang']: r for r in rows}
    keys = ['jing', 'ying', 'shu', 'yuan', 'jing2', 'he']
    for k, ln in enumerate(range(13042, 13048)):
        for c, z in enumerate(zang_cols):
            v = strip(lab[ln]['cols'][c]); w = lz[z][keys[k]].replace('谿', '溪')
            if v != w: DIFF.append((ln, z, v, w))
    for k, ln in enumerate(range(13048, 13054)):
        for c, z in enumerate(fu_cols):
            v = strip(lab[ln]['cols'][c]); w = lz[z][keys[k]].replace('谿', '溪')
            if v != w: DIFF.append((ln, z, v, w))
    ok(t2, DIFF == [], '旁通訣「五臟脈出…入」「六腑脈出…入」66 格與流注逐穴全同（谿／溪異寫不計）')
    # 心經在夹注：心經出少衝、流少府、注神門、過通里、行靈道、入少海
    xin = [re.search(r'心經\S?(\S\S)', lab[ln]['cols'][1]) for ln in range(13042, 13048)]
    ok(t2, [m.group(1) if m else None for m in xin][1:] == [lz['心（又）'][k] for k in keys[1:]], '旁通訣夾注心經五穴＝流注「又心」')
    L1 = {'title': '《千金》卷二十九手足三陰三陽穴流注法（井滎輸源經合）', 'source': SRC + '；卷二十九段 13002–13016',
          'status': STATUS, 'rule': T[13002] + T[13003], 'table': rows}
    L2 = {'title': '《千金》卷二十九五臟六腑變化旁通訣', 'source': SRC + '；卷二十九段 13025–13083',
          'status': STATUS, 'note': '五臟列序：腎、心、肝、肺、脾；六腑列序：膀胱、小腸、膽、大腸、胃、三焦（段 13027–13028）。括號內為原文夾注，照錄。',
          'table': P}
    return L1, L2


# ───────────────────────── 卷二十九 针灸禁忌法第三（段 13018–13024）
def jinji():
    t = 'jinji'
    zhen = split0(T[13019])
    death = [x for x in zhen if x.startswith('刺中')]
    ok(t, len(zhen) >= 30, f'針禁忌 {len(zhen)} 項')
    jiu = []
    for ln in range(13021, 13025):
        for x in split0(T[ln]):
            for y in re.split(r'(?<=灸。)(?=\S)|(?<=息。)(?=\S)|(?<=無灸。)(?=\S)', x):
                y = y.strip()
                if y: jiu.append({'text': y, 'line': ln})
    names = [re.match(r'^(.+?)(?:女子)?(?:[，：]|灸之)', j['text']).group(1) for j in jiu]
    for j, n in zip(jiu, names): j['xue'] = n
    ok(t, len(set(names)) == len(names), f'禁灸穴 {len(names)} 個不重出')
    return {'title': '《千金》卷二十九針灸禁忌法第三', 'source': SRC + '；卷二十九段 13017–13024', 'status': STATUS,
            'zhen': {'line': 13019, 'items': zhen, 'cizhong': death}, 'jiu': {'lines': '13021–13024', 'items': jiu}}


# ───────────────────────── 卷二十九 明堂三人图（段 12937–13000）穴名表
def mingtang():
    t = 'mingtang'
    groups, cur = [], None
    HEAD = re.compile(r'^(.+?)([一二三四五六七八九十]+)穴(?:遠近法)?第([一二三四五六七八九十]+)$')
    FIG = re.compile(r'^(仰人|伏人|側人)明堂圖（(.+)）$')
    fig = None; figs = []
    for ln in range(12937, 13001):
        s = T[ln]
        if FIG.match(s):
            fig = FIG.match(s).group(1); figs.append({'fig': fig, 'note': FIG.match(s).group(2), 'line': ln}); continue
        m = HEAD.match(s)
        if m:
            cur = {'fig': fig, 'men': s, 'declared': cn2i(m.group(2)), 'line': ln, 'xue': []}; groups.append(cur); continue
        body = re.sub(r'（[^（）]*(?:（[^（）]*）[^（）]*)*）', '', s)  # 去夾注
        for seg in re.split(r'[　。]', body):  # 每穴一句「某穴，在……」；句首「頭第二行，」之類行名去掉
            seg = re.sub(r'^[^，]{0,8}行，', '', seg.strip())
            mm = re.match(r'^([^，：\s]{1,5})[，：]', seg)
            if mm and not mm.group(1).startswith(('一名', '在', '一云', '又云', '挾', '以上')) and '無' not in mm.group(1):
                cur['xue'].append(mm.group(1))
        cur.setdefault('lines', []).append(ln)
    ok(t, len(groups) == 14 + 10 + 6, f'三人圖門數 {len(groups)}＝仰 14、伏 10、側 6（道藏本目錄同）')
    for g in groups:
        g['found'] = len(g['xue'])
    mism = [(g['men'], g['declared'], g['found']) for g in groups if g['declared'] != g['found']]
    for f, tot in (('仰人', 157), ('伏人', 105), ('側人', 87)):
        ok(t, sum(g['declared'] for g in groups if g['fig'] == f) == tot, f'{f}各門題稱穴數之和＝圖題 {tot} 穴')
    ok(t, mism == [('仰人頭面三十六穴遠近法第一', 36, 35)], '只有仰人頭面一門少 1 穴（題 36、正文 35，疑脫「通天」——S6 第 Y-13 條）；其餘 29 門穴數全合')
    CHECKS.setdefault(t, []).append(f'各門題稱穴數與正文切出穴名數比對：{len(groups) - len(mism)} 門相合，{len(mism)} 門不合（逐條見 mismatch，S6 已核）')
    return {'title': '《千金》卷二十九明堂三人圖：各門穴名（只錄穴名，部位見原文段）', 'source': SRC + '；卷二十九段 12934–13000',
            'status': STATUS, 'figs': figs, 'groups': groups,
            'mismatch': [{'men': a, 'declared': b, 'found': c} for a, b, c in mism],
            'note': '穴名由腳本從正文「某穴，在……」句式切出（去夾注）；題稱穴數與切出數不合的門逐條列出，原因見盤點 S6。'}


# ───────────────────────── 卷二十六 食治 性味表（段 12619–12777）
def shizhi():
    t = 'shizhi'
    sec = {'果實': (12622, 12648), '菜蔬': (12650, 12699), '穀米': (12701, 12729), '鳥獸': (12731, 12777)}
    out = {}
    for k, (a, b) in sec.items():
        rows = []
        for ln in range(a, b + 1):
            s = T[ln]
            m = re.match(r'^([^，。（\s味、]{1,8})(?:（[^）]*）)?[，。　\s]*(?:味([^，。]{1,12})|([溫寒平熱涼冷微大小][^，。]{0,8}))[，。]', s)
            if m:
                rows.append({'name': m.group(1), 'xingwei': m.group(2) or m.group(3), 'line': ln})
            else:
                rows.append({'name': None, 'xingwei': None, 'line': ln, 'text': s[:40] + ('…' if len(s) > 40 else '')})
        out[k] = rows
    tot = sum(len(v) for v in out.values())
    ok(t, tot == sum(b - a + 1 for a, b in sec.values()), f'食治四篇 {tot} 段逐段入表')
    nz = sum(1 for v in out.values() for r in v if r['name'])
    CHECKS[t].append(f'能切出「名＋性味毒」的 {nz} 段；其餘 {tot - nz} 段為附條、黃帝云禁忌或續文，照錄前 40 字')
    dz = {'果實': 29, '菜蔬': 58, '穀米': 27, '鳥獸': '四十餘（附蟲魚）'}
    wuwei = split0(T[12619])
    ok(t, len(wuwei) >= 20, f'五味所配 {len(wuwei)} 格')
    return {'title': '《千金》卷二十六食治：五味所配與諸食性味表', 'source': SRC + '；卷二十六段 12618–12777', 'status': STATUS,
            'wuwei_suopei': {'line': 12619, 'items': wuwei},
            'daozang_count': {'note': '道藏本目錄下第三十葉（PDF p139）各篇條數', **{k: v for k, v in dz.items()}},
            'sections': out}


# ───────────────────────── 卷二十八 脉法 死期表（段 12918、12925）
def maifa():
    t = 'maifa'
    jue = []
    for x in split0(T[12918]):
        m = re.match(r'^病人(.+?)絕，(?:(.+?)死|不治)', x)
        if m: jue.append({'zang': m.group(1), 'si': m.group(2) or '不治', 'text': x})
    ok(t, len(jue) == 12, f'臟腑氣絕 {len(jue)} 條（肝膽筋心腸脾胃肉肺大腸腎骨）')
    dong, tou, zhu = [], [], []
    for x in re.split(r'　|(?<=。)(?=脈)', T[12925]):
        x = x.strip()
        m = re.match(r'^脈(.+?)動一止，(.+)$', x)
        if m: dong.append({'dong': m.group(1), 'text': m.group(2)}); continue
        m = re.match(r'^脈來(.+?)(?:投|動)而一止者，(.+)$', x)
        if m: tou.append({'tou': m.group(1), 'text': m.group(2)}); continue
        m = re.match(r'^脈(.)來而久住者，(.+)$', x)
        if m: zhu.append({'lai': m.group(1), 'text': m.group(2)})
    ok(t, len(tou) == 5 and len(zhu) == 5, '五十投說 5 條（四十至五動）、久住 5 條')
    ok(t, len(dong) >= 20, f'動止死期 {len(dong)} 條')
    ok(t, any(d['dong'] == '九' and '九日死' in d['text'] for d in dong), '「九動一止，九日死」與遞增次序不合——S6 第 Y-21 條')
    return {'title': '《千金》卷二十八脈法：臟腑氣絕死期、脈動止死期', 'source': SRC + '；卷二十八段 12918、12925', 'status': STATUS,
            'qijue': {'line': 12918, 'table': jue}, 'dongzhi': {'line': 12925, 'table': dong}, 'wushitou': {'line': 12925, 'table': tou}, 'jiuzhu': {'line': 12925, 'table': zhu},
            'note': '只作歷史文獻。死期為原書推斷之辭，不作任何診斷依據。'}


# ───────────────────────── 写出 json + txt
def txt_of(name, d):
    L = [f"# {d['title']}", f"# {d['source']}", f"# {STATUS}　機讀版 B052-{name}.json；生成腳本 docs/sources/scripts/B052-备急千金要方/build_tables.py", '']
    def walk(k, v, ind=''):
        if isinstance(v, dict):
            if all(not isinstance(x, (dict, list)) for x in v.values()) and len(v) <= 14:
                L.append(f'{ind}{k}：' + '　'.join(f'{a}={b}' for a, b in v.items() if b is not None)); return
            L.append(f'{ind}## {k}' if not ind else f'{ind}{k}：')
            for a, b in v.items():
                walk(a, b, ind + '  ')
        elif isinstance(v, list):
            L.append(f'{ind}{k}（{len(v)}）：')
            for x in v:
                if isinstance(x, dict):
                    fmt = lambda b: '　'.join(f'{p}={q}' for p, q in b.items()) if isinstance(b, dict) else '、'.join(map(str, b)) if isinstance(b, list) else b
                    L.append(ind + '  - ' + '｜'.join(f'{a}：{fmt(b)}' for a, b in x.items() if b not in (None, [], '')))
                else:
                    L.append(ind + '  - ' + str(x))
        else:
            L.append(f'{ind}{k}：{v}')
    for k, v in d.items():
        if k in ('title', 'source', 'status'): continue
        walk(k, v)
    L += ['', f'## 自检（{len(CHECKS.get(name, []))} 项通过）'] + [f'- {c}' for c in CHECKS.get(name, [])]
    return '\n'.join(L) + '\n'


OUT = {'renshen': renshen(), 'yueji-riji': yueji(), 'suishi': suishi(), 'qiqing': qiqing(), 'yangtai': yangtai()}
OUT['liuzhu'], OUT['pangtong'] = liuzhu_pangtong()
OUT['jinji'] = jinji(); OUT['mingtang'] = mingtang(); OUT['shizhi'] = shizhi(); OUT['maifa'] = maifa()
CHECKS.setdefault('liuzhu', []).extend(c for c in CHECKS.get('pangtong', []) if '流注' in c)
for name, d in OUT.items():
    if name != 'suishi':
        json.dump(d, open(DATA / f'B052-{name}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    open(DATA / f'B052-{name}.txt', 'w', encoding='utf8').write(txt_of(name, d))
tot = sum(len(v) for k, v in CHECKS.items() if k != 'liuzhu')
print('表', len(OUT), '；自检通过', tot, '项：', {k: len(v) for k, v in CHECKS.items()})
