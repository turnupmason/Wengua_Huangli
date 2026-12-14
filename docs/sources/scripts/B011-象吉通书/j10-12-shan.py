# B011 卷十二「详订二十四山」（中 54775–57562）→ 机读：逐山 克择、旺相分金、太阳开门放水、召诸吉神、避诸凶神、
#   考定竖造／安葬逐月吉日定局（四维山各分两兼向）、考正时家吉凶定局；另出吉日表 B011-jiri-j10-12.json（并入 B011-jiri.json 用）。
# 先跑 j10-12-dump.py；运行：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/j10-12-shan.py
# 录入：月份标得清楚的按「N月：」自动切；文本框多栏串排、月名与内容分离的月份，逐月人工定位（MANUAL 表，每条注依据：
#   本书段号＋B078《永吉通书》卷八同山同月比定）。原印异文照录 printed，校改另记。AI 录入整理；创始人 2026-12-06 授权默认审定。
# 自检：① 24 山、56 表（20 山各 2 表＋艮巽坤乾各 4 表）、每表 12 月齐；② 干支合法；③ 「坐三杀」月＝按坐山三合推（寅午戌山…）复算；
#   「冲破」月＝月建冲坐山；④ 与 B078 卷八同山同表逐月重合率；⑤ 时家定局 12 时齐。
import importlib.util, json, re
from pathlib import Path

_s = importlib.util.spec_from_file_location('c', Path(__file__).with_name('j10-12-common.py'))
C = importlib.util.module_from_spec(_s)
_s.loader.exec_module(C)
GAN, ZHI, JZ, SH, MON = C.GAN, C.ZHI, C.JZ, C.SH, C.MON
MN = {m: i + 1 for i, m in enumerate(MON)} | {'腊': 12, '卜': 10, '冬': 11}

R = [r for r in C.rows('中', 54775, 57562) if r[3]]
TXT = [(n, ('T' in t), x) for _, n, t, x in R]

# ---------- 分山 ----------
heads = [i for i, (n, t, x) in enumerate(TXT) if re.match(r'^[' + SH + r']山[' + SH + r']向', x)]
assert len(heads) == 24
SHAN = {}
for k, i in enumerate(heads):
    j = heads[k + 1] if k + 1 < len(heads) else len(TXT)
    SHAN[TXT[i][2][0]] = TXT[i:j]

TITLE = re.compile(r'考[定正放]?.{0,6}?(竖造|安葬)|(竖造|安葬).{0,4}?吉日定|考定逐月吉日安葬|考定逐月竖造')


def kind_of(x):
    m = TITLE.search(x)
    if not m:
        return None
    k = m.group(1) or m.group(2) or ('安葬' if '安葬' in x else '竖造')
    jian = re.search(r'兼([子丑寅卯辰巳午未申酉戌亥乾坤艮巽己戊])', x)
    j = jian.group(1).replace('己', '巳').replace('戊', '戌') if jian else ''
    return k, j


JIAN = {'艮': {'丑': '兼丑未', '寅': '兼寅申'}, '巽': {'辰': '兼辰戌', '巳': '兼巳亥'}, '坤': {'丑': '兼丑未', '寅': '兼寅申'}, '乾': {'辰': '兼辰戌', '巳': '兼巳亥'}}
MSEG = re.compile(r'(正|二|三|四|五|六|七|八|九|十一|十二|十|腊)月\s*(?:[：:]|$)')
GZ = re.compile(r'[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]')
FIXC = str.maketrans({'西': '酉', '已': '巳', '末': '未', 'T': '丁', '内': '丙', '申': '申'})


def auto_months(lines):
    """按「N月：」切；返回 {月号: (原文, 段)}，以及无月名的残段。"""
    out, rest, last = {}, [], None
    for n, t, x in lines:
        x = x.replace('|', ' ').lstrip(':：')
        segs = MSEG.split(x)
        if segs[0].strip():
            if last and len(segs) == 1 and (not out[last][0].strip() or out[last][0].rstrip().endswith(('、', '，', ','))):
                out[last] = (out[last][0] + segs[0].strip(), out[last][1])  # 上月行尾未完（或月名单占一格），续行
            else:
                rest.append((n, segs[0].strip()))
        for a in range(1, len(segs), 2):
            m = MN[segs[a]]
            body = segs[a + 1].strip()
            if m in out:
                out[m] = (out[m][0] + body, out[m][1])
            else:
                out[m] = (body, n)
            last = m
    return out, rest


TABLES, SECTIONS = {}, {}
prev = None
for s, lines in SHAN.items():
    sec = {'段': f'中 {lines[0][0]}–{lines[-1][0]}', '题': lines[0][2], '克择': [], '分金': [], '太阳开门放水': [], '召吉': [], '避凶': [], '时家': [], '其他': []}
    cur, tbl = None, None
    for n, t, x in lines[1:]:
        if re.search(r'召诸吉神$', x):
            cur = '召吉'; continue
        if re.search(r'避诸凶神$', x):
            cur = '避凶'; continue
        if re.search(r'旺相分金', x):
            cur = '分金'; continue
        if re.search(r'时家吉凶定局', x):
            cur = '时家'; tbl = None
            x = re.sub(r'考[正定]时家吉凶定局', '', x).strip()
            if not x:
                continue
        k = kind_of(x)
        if k and not x.startswith('•'):
            j = JIAN[s][k[1]] if s in JIAN and k[1] in JIAN[s] else ''
            tbl = (s, j, k[0])
            if tbl in TABLES and s in JIAN:  # 乾山第二组题 OCR 作「兼辰戌／兼辰己」，实为兼巳亥（第一组已是兼辰戌）
                j = [v for v in JIAN[s].values() if v != j][0]
                tbl = (s, j, k[0])
            TABLES.setdefault(tbl, {'段': n, '题': x, 'lines': []})
            rest = TITLE.split(x, 1)[-1] if False else re.sub(r'^.*?定[局旨]', '', x)
            if rest.strip():
                TABLES[tbl]['lines'].append((n, t, rest.strip()))
            cur = 'tbl'
            continue
        if re.fullmatch(r'([子丑寅卯辰巳午未申酉戌亥妥書]\s*(坐杀|[吉凶平破次言宼])[\sI|丨!;:\-［]*)+.*?', x.replace(' ', '')) and re.match(r'^[子丑寅卯辰巳午未申酉戌亥]', x) and len(re.sub(r'[\sI|丨!;:\-［]', '', x)) <= 40 and not re.search(r'[、，。]', x):
            # 时家表紧接在下一山题后、克择前出现的，属上一山（排版跨页）
            (SECTIONS[prev]['时家'] if prev and not sec['克择'] else sec['时家']).append((n, x)); continue
        if cur == 'tbl' and tbl:
            TABLES[tbl]['lines'].append((n, t, x)); continue
        if x.startswith('克择') or (cur is None and not sec['克择']):
            sec['克择'].append((n, x)); continue
        if '真历数太阳' in x or '开门' in x or '放水' in x:
            sec['太阳开门放水'].append((n, x)); continue
        if cur in ('分金', '召吉', '避凶'):
            sec[cur].append((n, x)); continue
        sec['其他'].append((n, x))
    SECTIONS[s] = sec
    prev = s

want = [(s, j, k) for s in SH for j in (list(JIAN[s].values()) if s in JIAN else ['']) for k in ('竖造', '安葬')]
print('表数', len(TABLES), '应', len(want), '缺', [w for w in want if w not in TABLES], '多', [w for w in TABLES if w not in want])

if __name__ == '__main__' and 'probe' in __import__('sys').argv:
    for key in want:
        if key not in TABLES:
            continue
        mm, rest = auto_months(TABLES[key]['lines'])
        flag = [m for m in range(1, 13) if m not in mm or not mm[m][0] or mm[m][0].rstrip().endswith(('、', '，', ','))]
        print('====', key, TABLES[key]['段'], '可疑月', flag)
        for m in range(1, 13):
            if m in mm:
                print(f'  {m}: {mm[m][0]}  ({mm[m][1]})')
        for n, x in rest:
            print(f'  ~{n}: {x}')
    raise SystemExit

# ---------- 合成：自动切月 ＋ 人工定位 ----------
_m = importlib.util.spec_from_file_location('m', Path(__file__).with_name('j10-12-shan-manual.py'))
M = importlib.util.module_from_spec(_m)
_m.loader.exec_module(M)
HAI = [(n, t, x) for n, t, x in TXT if 57489 <= n <= 57515]  # 亥山安葬表（表格）排在题前
GRADEW = [('上吉', '吉'), ('大吉', '吉'), ('次吉', '次吉'), ('向杀平', '向杀'), ('平', '平'), ('向杀', '向杀'), ('向煞', '向杀'), ('吉', '吉'), ('次', '次吉'), ('言', '吉')]
FIXGZ = {'申子': '甲子', '甲未': '己未', '申寅': '甲寅', '丁己': '丁巳', '己辰': '戊辰'}


def parse_month(txt):
    """原文 → {注: [坐三杀/冲破/剑锋杀/无吉], 吉/次吉/平/向杀/未注/不用: [干支或某日]}"""
    t = re.sub(r'[\s　]', '', txt).replace('，', ',').replace('；', ',').replace('。', ',').replace('：', ',')
    rec = {}
    for k, w in (('坐三杀', r'坐[三二]?[杀煞]|三[杀煞]'), ('冲破', r'冲破|冲杀'), ('剑锋杀', r'剑锋'), ('无吉', r'无上?吉')):
        if re.search(w, t):
            rec.setdefault('注', []).append(k)
    for clause in t.split(','):
        c = re.sub(r'[GOo°0C\-丄]$', '', clause)
        toks = re.findall(r'四[子丑寅卯辰巳午未申酉戌亥]日|[甲乙丙丁戊己庚辛壬癸申内T][子丑寅卯辰巳午未申酉戌亥己]|[子丑寅卯辰巳午未申酉戌亥]日|开日|明日|建日', c)
        if not toks:
            continue
        g = next((v for k, v in GRADEW if c.endswith(k) or c.endswith(k + '日')), None)
        if g is None:
            g = '向杀' if re.search('向[杀煞]', c) else '未注'
        if '不用' in c:
            g = '不用'
        out = []
        for x in toks:
            x = FIXGZ.get(x, x).replace('内', '丙').replace('T', '丁')
            if len(x) == 2 and x[1] == '己':
                x = x[0] + '巳'
            out.append(x)
        rec.setdefault(g, []).extend(out)
    return rec


FINAL, bad = {}, []
for key in want:
    mm, rest = auto_months(TABLES[key]['lines']) if key != ('亥', '', '安葬') else auto_months(HAI)
    man = M.MANUAL.get(key, {})
    rec = {'题': TABLES[key]['题'], '段': TABLES[key]['段'], 'months': {}}
    for m in range(1, 13):
        if m in man and man[m][0] is not None:
            txt, para, how = man[m]
        elif m in mm:
            txt, para, how = mm[m][0], str(mm[m][1]), '原有月名'
        else:
            txt, para, how = '', '—', '缺'
        txt = re.sub(r'[GO°C]$|[o。，,]$', '', txt.strip()).strip()
        p = parse_month(txt) if txt else {}
        rec['months'][MON[m - 1]] = {'原文': txt, '段': para, '定位': how, **p}
        for g, v in p.items():
            if g != '注':
                bad += [f'{key}{m}月 {x}' for x in v if len(x) == 2 and x not in JZ and not x.endswith('日')]
    FINAL[key] = rec
print('不成干支', bad)

# ---------- 自检 ----------
SANHE = ['申子辰', '寅午戌', '亥卯未', '巳酉丑']
SANSHA_OF = {'申子辰': '巳午未', '寅午戌': '亥子丑', '亥卯未': '申酉戌', '巳酉丑': '寅卯辰'}
GONG3 = {'壬': '亥子丑', '子': '亥子丑', '癸': '亥子丑', '丑': '亥子丑', '寅': '寅卯辰', '甲': '寅卯辰', '卯': '寅卯辰', '乙': '寅卯辰',
         '辰': '寅卯辰', '巳': '巳午未', '丙': '巳午未', '午': '巳午未', '丁': '巳午未', '未': '巳午未', '申': '申酉戌',
         '庚': '申酉戌', '酉': '申酉戌', '辛': '申酉戌', '戌': '申酉戌', '亥': '亥子丑',
         ('艮', '兼丑未'): '亥子丑', ('艮', '兼寅申'): '寅卯辰', ('巽', '兼辰戌'): '寅卯辰', ('巽', '兼巳亥'): '巳午未',
         ('坤', '兼丑未'): '巳午未', ('坤', '兼寅申'): '申酉戌', ('乾', '兼辰戌'): '申酉戌', ('乾', '兼巳亥'): '亥子丑'}
MZ = '寅卯辰巳午未申酉戌亥子丑'  # 正月建寅


def sansha_months(s, jian):
    """坐山所在方为某三合月的三煞方即坐三杀；四维山按兼向定方（艮兼丑属北、兼寅属东……）。"""
    g3 = GONG3[(s, jian)] if s in '艮巽坤乾' else GONG3[s]
    return {m + 1 for m in range(12) if SANSHA_OF[next(k for k in SANHE if MZ[m] in k)] == g3}


chk = {'坐三杀月合': 0, '坐三杀月不合': [], '冲破月合': 0, '冲破月不合': []}
for (s, j, k), rec in FINAL.items():
    exp = sansha_months(s, j)
    got = {MON.index(m) + 1 for m, v in rec['months'].items() if '坐三杀' in v.get('注', [])}
    # 坐三杀月同时冲破或逢剑锋时，书只印冲破／剑锋，不重出坐三杀
    alt = {MON.index(m) + 1 for m, v in rec['months'].items() if {'冲破', '剑锋杀'} & set(v.get('注', []))}
    chk['坐三杀月合'] += len(exp & (got | alt))
    if not (got <= exp and exp <= got | alt):
        chk['坐三杀月不合'].append(f'{s}{j}{k} 推{sorted(exp)} 印{sorted(got)}')
    if s in ZHI:
        cm = MZ.index(ZHI[(ZHI.index(s) + 6) % 12]) + 1
        got_c = {MON.index(m) + 1 for m, v in rec['months'].items() if '冲破' in v.get('注', [])}
        if got_c and got_c != {cm}:
            chk['冲破月不合'].append(f'{s}{k} 推{cm} 印{sorted(got_c)}')
        elif got_c:
            chk['冲破月合'] += 1
print('坐三杀复算 合', chk['坐三杀月合'], '不合', len(chk['坐三杀月不合']))
for x in chk['坐三杀月不合']:
    print('  ', x)
print('冲破复算', chk['冲破月合'], chk['冲破月不合'])

# 与 B078 卷八同表互核（逐月干支集合 Jaccard 平均）
B78 = {x['shan']: x for x in json.loads((C.DATA / 'B078-24shan.json').read_text(encoding='utf-8'))['shan']}
JMAP = {'兼丑未': ('兼丑未', '兼未丑'), '兼寅申': ('兼寅申', '兼申寅'), '兼辰戌': ('兼辰戌', '兼戌辰'), '兼巳亥': ('兼巳亥', '兼亥巳')}
xc = []
for (s, j, k), rec in FINAL.items():
    tb = B78[s]['shuzao' if k == '竖造' else 'anzang']
    key = next((x for x in tb if (not j and x == '') or (j and x in JMAP[j])), None)
    if key is None:
        continue
    same = tot = 0
    for m in range(1, 13):
        a = {x for g, v in rec['months'][MON[m - 1]].items() if g in ('吉', '次吉', '平', '未注', '向杀') for x in v if x in JZ}
        b = set(GZ.findall(tb[key].get(str(m), '')))
        if a or b:
            tot += 1
            same += len(a & b) / max(1, len(a | b))
    rec['永吉卷八逐月重合'] = round(same / max(1, tot), 2)
    xc.append((rec['永吉卷八逐月重合'], s, j, k))
print('与永吉卷八同表平均重合', round(sum(x[0] for x in xc) / len(xc), 2), '表数', len(xc), '最低', sorted(xc)[:6])

# 时家定局
for s, sec in SECTIONS.items():
    t = ''.join(x for _, x in sec['时家']).replace('|', '').replace('I', '').replace(' ', '')
    pairs = re.findall(r'([子丑寅卯辰巳午未申酉戌亥妥書])(坐杀|[吉凶平破次言宼])', t)
    sec['时家定局'] = {({'妥': '亥', '書': '酉'}.get(a, a)): ({'言': '吉', '宼': '凶'}.get(b, b)) for a, b in pairs}
miss_sj = {s: [z for z in ZHI if z not in sec['时家定局']] for s, sec in SECTIONS.items() if len(sec['时家定局']) < 12}
print('时家定局不足 12 时', miss_sj)

# ---------- 输出 ----------
out = {'_source': C.SRC + '；卷十二「详订二十四山」中 54775–57562', '_review': C.REVIEW, '_script': 'docs/sources/scripts/B011-象吉通书/j10-12-shan.py',
       '_note': '逐山：克择（坐山生旺、禄马贵人）、分金（兼向、分金、透地龙、宿度、七十二龙、课格）、太阳开门放水、召吉（五运、六气、通天窍、走马六壬、金精鳌极、玉环斗首）、'
                '避凶（冲丁杀、正／傍阴府、箭刃、燥天火、燥地火、星曜、山方杀、日流太岁、消灭）、时家定局（十二时吉凶）；tables：竖造／安葬逐月吉日定局，'
                'months.<月>：原文、段、定位（原有月名／人工定位依据）、注（坐三杀、冲破、剑锋杀、无吉）、吉／次吉／平／向杀／未注／不用 干支或某日。'
                '卷首「正五行龙运／洪范山运／八卦向运定局」与五年干变运表录在 head。',
       'selfcheck': {**chk, '不成干支': bad, '时家不足': miss_sj, '永吉卷八逐月重合': {f'{s}{j}{k}': r for r, s, j, k in xc}},
       'head': [f'〔{n}〕{x}' for n, t, x in TXT if n < heads and False] if False else [f'〔{n}〕{x}' for n, t, x in TXT[:heads[0]]],
       'shan': {s: {k: ([f'〔{n}〕{x}' for n, x in v] if isinstance(v, list) else v) for k, v in sec.items()} for s, sec in SECTIONS.items()},
       'tables': [{'山': s, '兼': j, '事': k, **rec} for (s, j, k), rec in FINAL.items()]}
L = [f'# B011 卷十二 详订二十四山（{out["_source"]}）', f'# {C.REVIEW}；机读版 B011-j10-12-24shan.json；脚本 {out["_script"]}', '']
L += ['## 卷首'] + ['  ' + x for x in out['head']]
for s, sec in out['shan'].items():
    L.append(f'## {sec["题"]}（{sec["段"]}）')
    for k in ('克择', '分金', '太阳开门放水', '召吉', '避凶', '其他'):
        L += [f'  {k}：{x}' for x in sec[k]]
    L.append('  时家：' + ' '.join(f'{z}{sec["时家定局"].get(z, "?")}' for z in ZHI))
    for t in out['tables']:
        if t['山'] == s:
            L.append(f'  【{t["兼"]}{t["事"]}】（{t["段"]}）')
            for m, v in t['months'].items():
                L.append(f'    {m}月：{v["原文"] or "（缺）"}' + ('' if v['定位'] == '原有月名' else f'　〔{v["定位"]}〕'))
C.dump('B011-j10-12-24shan', out, L)

# ---------- 吉日表（并入 B011-jiri.json 用；旧 idx 0–7 按段号对应） ----------
OLD = json.loads((C.DATA / 'B011-jiri.json').read_text(encoding='utf-8'))['表']
jiri = []
for (s, j, k), rec in FINAL.items():
    mo = rec['months']
    months = {m: [x for g in ('吉', '未注') for x in mo[m].get(g, [])] for m in MON}
    extra = {m: [x for g in ('次吉', '平') for x in mo[m].get(g, [])] for m in MON if any(mo[m].get(g) for g in ('次吉', '平'))}
    lo, hi = rec['段'], max(int(re.findall(r'\d{5}', v['段'])[-1]) for v in mo.values() if re.findall(r'\d{5}', v['段']))
    idx = [i for i, t in enumerate(OLD[:8]) if lo <= t['段'] <= hi and k in t['篇名']]
    jiri.append({'篇名': re.sub(r'^[。O]\s*', '', rec['题']).strip(), '册': '中', '段': rec['段'], '卷': '12', 'months': months, 'extra': extra, '通用': [],
                 '宜忌注': [f'{m}月：{"、".join(mo[m]["注"])}' for m in MON if mo[m].get('注')]
                         + [f'{m}月向杀：{"、".join(mo[m]["向杀"])}' for m in MON if mo[m].get('向杀')]
                         + [f'{m}月不用：{"、".join(mo[m]["不用"])}' for m in MON if mo[m].get('不用')],
                 '月份齐全': all(mo[m]['原文'] for m in MON), 'idx': idx[0] if idx else None,
                 '校': [f'{m}月：{mo[m]["定位"]}（段 {mo[m]["段"]}）' for m in MON if mo[m]['定位'] != '原有月名'], '山': s, '兼': j, '事': k})
seen = sorted(t['idx'] for t in jiri if t['idx'] is not None)
print('旧 idx 对上', seen)
jobj = {'_source': out['_source'], '_review': C.REVIEW, '_script': out['_script'],
        '_note': '卷十二 56 张坐山逐月竖造／安葬吉日定局：months＝吉（含未注等第者），extra＝次吉、平；向杀、坐三杀、冲破、剑锋杀、不用记在宜忌注。'
                 'idx＝旧 B011-jiri.json 序号（0–7），null＝新收。逐月原文与定位依据见 B011-j10-12-24shan.json。',
        '表': jiri}
L = ['# B011 卷十二 坐山逐月吉日表（并入 B011-jiri.json 用）', f'# {C.REVIEW}；机读版 B011-jiri-j10-12.json', '']
for t in jiri:
    L.append(f'## {t["篇名"]}（中 {t["段"]}；旧 idx {t["idx"]}）')
    for m in MON:
        L.append(f'  {m}月：{" ".join(t["months"][m]) or "—"}' + (f'　次／平：{" ".join(t["extra"][m])}' if m in t['extra'] else ''))
    L += ['  注：' + x for x in t['宜忌注']]
C.dump('B011-jiri-j10-12', jobj, L)
