# B011 卷十一 前论（上 18989–20436）与卷末跋（中 54769–54773）→ 机读：
#   ① 诸星发用召吉法、开山立向修方吉神／凶神注并诗例：逐条（名、段、释义原文、诗例原文、所属组）
#   ② 杨、曾造葬日家一览：四库龙运 × 五年干 → 年／月／竖造日／安葬日 宜忌、时忌；自检＝忌项须为纳音克运、宜项不得克运
#   ③ 二十四位龙运泊宫吉凶定局：四库龙运 × 五年干 → 逐月泊宫与吉凶字
# 先跑 j10-12-dump.py；运行：python -X utf8 -P -E docs/sources/scripts/B011-象吉通书/j10-12-j11doc.py
# 输出 docs/sources/data/B011-j10-12-shenshazhu.json/.txt、B011-j10-12-yangzeng.json/.txt
# 原文为清代通书正文（OCR 读本），陈明注释不收。AI 录入整理；创始人 2026-12-06 授权默认审定。
import importlib.util, re
from pathlib import Path

_s = importlib.util.spec_from_file_location('c', Path(__file__).with_name('j10-12-common.py'))
C = importlib.util.module_from_spec(_s)
_s.loader.exec_module(C)
GAN, ZHI, JZ = C.GAN, C.ZHI, C.JZ

R = [r for r in C.rows('上', 18989, 20436) if r[3] and 'T' not in r[2]]

# ---------- ① 神煞注 ----------
SEC = [(18995, '六十年二十四山吉凶神定局总说'), (19005, '论诸星发用召吉法'), (19115, '开山立向修方吉神注并诗例'), (19164, '开山立向修方凶神注并诗例'),
       (19248, '修方凶神注并诗例'), (19411, '二十八宿值日占风雨阴晴歌诀'), (19432, '开山立向修方凶神注并诗例（续）'), (19636, '四利三元十二年吉凶神同位'),
       (19640, '月家飞宫诸神'), (19731, '原五行（吴景鸾进呈表、六家五行）'), (19783, '纳音五运长生定局'), (19879, '龙运干禄贵刃空亡'),
       (19943, '二十四位龙运泊宫吉凶定局'), (20054, '龙运泊宫克应总歌'), (20147, '杨、曾造葬日家一览'), (20292, '龙运、山运、向运五行'),
       (20305, '山家墓运洪范五行例'), (20325, '原二十四山阴阳'), (20339, '年月日时阴阳'), (20344, '阴府太岁、八卦纳甲化气、阴府死活'),
       (20394, '阴阳消灭'), (20404, '三煞（制化、刘春沂起例）'), (20418, '皇天炙退'), (20425, '论制伏太岁、岁破')]
sec_of = lambda n: [t for a, t in SEC if a <= n][-1] if n >= SEC[0][0] else '卷首'
ENT = re.compile(r'^([^\s：:，。、；（）《》]{2,12})\s*[:：](.*)$')
ents, cur = [], None
for _, n, _, x in R:
    if n < 18995 or n >= 20437:
        continue
    m = ENT.match(x)
    if m and not re.match(r'^(诗例|诀云|口诀|又|经云|假如|如|一云|注云|按|订证|制伏|峨山曰)', m.group(1)):
        cur = {'名': m.group(1), '段': n, '组': sec_of(n), '释': m.group(2).strip(), '诗例': []}
        ents.append(cur)
    elif cur and sec_of(n) == cur['组']:
        cur['诗例'].append(f'〔{n}〕{x}')
    else:  # 小题行或组首无名段：单列，保证每段都落到条目里
        cur = {'名': '（题／总说）', '段': n, '组': sec_of(n), '释': x, '诗例': []}
        ents.append(cur)
nlines = sum(1 for _, n, _, x in R if 18995 <= n < 20437)
assert nlines == len(ents) + sum(len(e['诗例']) for e in ents), '神煞注有段未收'
print('神煞注条目', len(ents), '段', nlines)
assert len(ents) > 120

# ---------- ② 杨曾造葬日家一览 ----------
NAYIN = {}
NYW = list('金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水')  # 六十甲子纳音，两日一组，海中金起
for i, gz in enumerate(JZ):
    NAYIN[gz] = NYW[i // 2]
assert (NAYIN['甲子'], NAYIN['丙寅'], NAYIN['戊辰'], NAYIN['戊子'], NAYIN['甲午'], NAYIN['戊午'], NAYIN['壬戌']) == tuple('金火木火金火水')
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}
GZ = re.compile(r'[甲乙丙丁戊己庚辛壬癸「口][子丑寅卯辰巳午未申酉戌亥西已末]')
FIXC = str.maketrans({'西': '酉', '已': '巳', '末': '未', '「': '丁'})
yz = R and [r for r in R if 20147 <= r[1] <= 20291]
blocks, cur, fixes = [], None, []
for _, n, _, x in yz:
    m = re.match(r'^(甲己|乙庚|丙辛|丁壬|戊癸)年用.*?([甲乙丙丁戊己庚辛壬癸][丑辰未戌])([金木水火土])运', x)
    if m:
        yx = NAYIN[m.group(2)]  # 运名以干支纳音为准：原印「乙庚年用癸未水运」，癸未纳音木，下文忌金、本卷 20026「乙庚年癸未木运」，改作木运
        if yx != m.group(3):
            fixes.append(f'{n} 原印「{m.group(2)}{m.group(3)}运」，{m.group(2)}纳音{yx}，改作{yx}运（本卷 20026、20301 同作{yx}运，忌项亦合）')
        cur = {'年干': m.group(1), '运': m.group(2) + yx + '运', '运行': yx, '段': n, '原': [x]}
        blocks.append(cur)
        continue
    if re.match(r'^龙运|^山运', x):
        cur = None
        blocks.append({'库说明': x, '段': n})
        continue
    if cur:
        cur['原'].append(x)
yz_out, bad = [], []
for b in blocks:
    if '原' not in b:
        yz_out.append(b)
        continue
    rec = {'年干': b['年干'], '运': b['运'], '段': b['段']}
    txt = ''.join(b['原']).replace(' ', '')
    segs = re.split(r"(年宜用|月[宜肓]用|[日月口']?竖造宜用|[日口']?安葬宜用|时造葬)", txt)
    KEY = {'年宜用': '年', '月宜用': '月', '月肓用': '月'}
    for a in range(1, len(segs) - 1, 2):
        k = KEY.get(segs[a], '竖造' if '竖造' in segs[a] else '安葬' if '安葬' in segs[a] else None)
        if not k:
            continue
        yi, _, ji = segs[a + 1].partition('忌用')
        dz = re.search(r'[，,。]([^，,。]*?)年?冬至后', ji)
        if dz:  # 「某某年冬至后用某运克山」另记
            rec[k + '冬至后克'] = [g.translate(FIXC) for g in GZ.findall(dz.group(1))]
        ji = re.split(r'克山|克龙|，\s*克|立山', ji)[0]
        for part, key in ((yi, '宜'), (ji, '忌')):
            gs = [g.translate(FIXC) for g in GZ.findall(part)]
            bad_gz = [g for g in gs if g not in JZ]
            if bad_gz:
                fixes.append(f'{b["段"]} {k}{key} 不成干支 {"、".join(bad_gz)}（OCR），不收')
            rec[k + key] = [g for g in gs if g in JZ]
    t = re.search(r'时造葬忌用纳音(?:属)?([金木水火土])时', txt)
    rec['时忌'] = t.group(1) + '时' if t else None
    rec['原文'] = b['原']
    kewx = next(w for w, k in KE.items() if k == b['运行'])  # 克运的五行
    for k in ('竖造忌', '安葬忌'):
        for g in rec.get(k, []):
            if NAYIN.get(g) != kewx:
                bad.append(f'{b["运"]}{b["年干"]} {k} {g} 纳音{NAYIN.get(g)} 非克运之{kewx}')
    for k in ('竖造宜', '安葬宜'):
        for g in rec.get(k, []):
            if NAYIN.get(g) == kewx:
                bad.append(f'{b["运"]}{b["年干"]} {k} {g} 纳音{kewx}克运')
    if rec['时忌'] and rec['时忌'][0] != kewx:
        bad.append(f'{b["运"]}{b["年干"]} 时忌 {rec["时忌"]} 非克运之{kewx}')
    yz_out.append(rec)
print(fixes); print('杨曾日家块', sum(1 for r in yz_out if '运' in r), '纳音自检不合', len(bad))
for x in bad:
    print('  ', x)

# ---------- 输出 ----------
obj = {'_source': C.SRC + '；卷十一前论 上 19005–20436', '_review': C.REVIEW, '_script': 'docs/sources/scripts/B011-象吉通书/j10-12-j11doc.py',
       '_note': '逐条：名（原书条目名）、段、组（所在小题）、释（原文释义，OCR 读本，未改字）、诗例（随后的诗例、诀、假如例，各注段号）。'
                '各神煞起例的今译与推法见 docs/knowledge/zeri/B011-卷10-12-禽遁与六十年山家神煞.md。',
       'sections': [{'起段': a, '题': t} for a, t in SEC], 'entries': ents}
L = [f'# B011 卷十一 诸星发用与开山立向修方吉凶神注（{obj["_source"]}）', f'# {C.REVIEW}；机读版 B011-j10-12-shenshazhu.json；脚本 {obj["_script"]}', '']
g0 = None
for e in ents:
    if e['组'] != g0:
        g0 = e['组']
        L += ['', f'## {g0}']
    L.append(f'【{e["名"]}】（{e["段"]}）{e["释"]}')
    L += ['    ' + p for p in e['诗例']]
C.dump('B011-j10-12-shenshazhu', obj, L)

obj2 = {'_source': C.SRC + '；卷十一「杨、曾造葬日家一览」上 20147–20291', '_review': C.REVIEW, '_script': obj['_script'],
        '_note': '四库龙运（丑、辰、未、戌）各五个年干组：运＝本年所用变运（冬至后用下年运）；年宜／年忌、月宜／月忌、竖造宜／忌、安葬宜／忌为干支日（OCR 西→酉、已→巳、末→未、「→丁 已改）；时忌＝纳音属某行之时。'
                 '自检：竖造、安葬的忌日纳音都应克本运，宜日不应克本运。',
        'fix': fixes, 'selfcheck': {'纳音不合': bad}, 'blocks': yz_out}
L = [f'# B011 卷十一 杨、曾造葬日家一览', f'# {C.REVIEW}；机读版 B011-j10-12-yangzeng.json', '']
for r in yz_out:
    if '库说明' in r:
        L.append(f'## {r["库说明"]}（{r["段"]}）')
        continue
    L.append(f'  {r["年干"]}年 {r["运"]}（{r["段"]}）')
    for k in ('年宜', '年忌', '年冬至后克', '月宜', '月忌', '竖造宜', '竖造忌', '安葬宜', '安葬忌'):
        if k in r:
            L.append(f'    {k}：{" ".join(r[k])}')
    L.append(f'    时忌：{r["时忌"]}')
C.dump('B011-j10-12-yangzeng', obj2, L)
