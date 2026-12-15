# B052 段落分类与方剂切分。被 build_kb.py、check_cover.py 调用；也可单独跑出统计：
#   python -X utf8 -P -E classify.py <paras.tsv> <structure.json>
# 段类：head 篇题/卷题；meta 类数、篇目数注；lun 论述证候禁忌等正文；fname 方名；indic 主治；ingr 药味；use 「上N味」用法；
#       fwen 单行方文；zhifang 「治…方：」无名方题；youfang 「又方」；zj 针灸法；sub 小标题（如「灸法」「针灸法：」）
import re, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from structure import load

NUM = '一二三四五六七八九十百'
DOSE = re.compile(r'（[^（）]*?(兩|銖|分|升|斤|枚|合|錢|撮|把|斗|尺|寸|具|片|莖|握|個|顆|粒|斛|圍|株|等分|各)[^（）]*?）')
USE = re.compile(rf'^(上|右)[{NUM}]+(味|物|種)|^(上|右)(件|藥|方|件藥|諸藥)')
ZJ = re.compile(r'^(又|若|并|並|亦)?(灸|針|刺)(?!熨|令)|灸[^。]{0,30}(壯|隨年)')
SUB = re.compile(r'^.{0,8}(灸法|針法|針灸法|灸|針灸)：?$')
LEAD_LUN = ('論', '凡', '夫', '問', '答', '黃帝', '岐伯', '扁鵲', '經言', '師曰')


def strip_paren(s):
    out, d = [], 0
    for ch in s:
        if ch == '（':
            d += 1; continue
        if ch == '）':
            d = max(0, d - 1); continue
        if d == 0:
            out.append(ch)
    return ''.join(out)


def is_ingr(t):
    if t.startswith(('治', '凡', '論', '又', '上', '右', '若', '此', '主', '其', '夫', '問', '答')):
        return False
    body = strip_paren(t)
    if '。' in body or '：' in body:
        return False
    toks = [x for x in re.split('[　，、 ]+', body) if x]
    if len(toks) >= 2 and all(len(x) <= 9 for x in toks):
        return True
    if DOSE.search(t) and len(body) <= 14:
        return True
    return False


def is_name(t):
    b = strip_paren(t)
    if not b or len(b) > 22 or re.search('[。，；：！？]', b):
        return False
    if t.startswith(('上', '右', '又', '凡', '論')):
        return False
    return True


FORMK = ('fname', 'indic', 'ingr', 'youfang', 'zhifang', 'fwen')
INDIC_LEAD = ('治', '主', '療', '凡', '若', '並治', '兼治', '此', '亦治', '又治', '常服', '補', '令')


# 不切方剂的篇：用药七情畏恶表、食治、脉法、针灸（逐段原文照录为论述）
NOFORM_JUAN = ('卷二十六', '卷二十八', '卷二十九', '卷三十')
NOFORM_PIAN = ('論用藥第六',)


def classify(T, J):
    kind = {}
    for j in J:
        for p in j['pian']:
            s, e = p['start'], p['end']
            if j['juan'] in NOFORM_JUAN or p['title'] in NOFORM_PIAN:
                kind[s] = 'head'
                for n in range(s + 1, e + 1):
                    kind[n] = 'meta' if (kind[n - 1] in ('head', 'meta') and re.match(r'^（[^（）]*）$', T[n]) and len(T[n]) <= 40) else 'lun'
                continue
            if p['title'] == '書題':
                kind[s] = 'head'; continue
            if p['title'].startswith('孫思邈自序'):
                kind[s] = 'lun'; continue
            kind[s] = 'head'
            for n in range(s + 1, e + 1):
                t = T[n]; prev = kind.get(n - 1); nxt = T.get(n + 1, '')
                if prev in ('head', 'meta') and re.match(r'^（[^（）]*）$', t) and len(t) <= 40:
                    k = 'meta'
                elif USE.match(t) or (prev in FORMK and t.startswith(('上', '右')) and not t.startswith(('上件', '上氣'))):
                    k = 'use'
                elif prev in ('zhifang', 'youfang', 'indic') and is_name(t) and is_ingr(nxt):
                    k = 'fname'
                elif t.startswith('又方'):
                    k = 'youfang'
                elif prev in ('fname', 'zhifang', 'indic', 'youfang', 'ingr') and is_ingr(t):
                    k = 'ingr'
                elif prev == 'fname':
                    k = 'zj' if ZJ.match(t) else 'indic'
                elif SUB.match(t):
                    k = 'sub'
                elif re.search(r'方[：:]', t) and len(t.split('方', 1)[0]) <= 70 and not t.startswith(LEAD_LUN):
                    k = 'zhifang'
                elif re.match(r'^(治|療|主|闢|辟|斷|除|去|令|止|下|消|小兒|婦人|產後|凡).{0,60}方[。]?$', t) and len(t) <= 70:
                    k = 'zhifang'
                elif (ZJ.search(t) and not t.startswith(LEAD_LUN)) or (prev in ('sub', 'zj') and re.search('灸|針|穴|壯', t)):
                    k = 'zj'
                elif prev in ('zhifang', 'indic') and not t.startswith(LEAD_LUN):
                    k = 'fwen'
                elif is_name(t) and not t.endswith('：') and (is_ingr(nxt) or nxt.startswith(INDIC_LEAD) or nxt.endswith(('方。', '方', '方：'))):
                    k = 'fname'
                else:
                    k = 'lun'
                kind[n] = k
    return kind


# 用法里抽时日、禁忌、服法时刻（原文分句照录，不改字）
KEY = re.compile(r'忌|慎|禁|勿|不得|莫|不可|[正二三四五六七八九十臘]月|[一二三四五六七八九十]日[^三再二一]|晦|朔|望日|旦|夜|晨|暮|時|春|夏|秋|冬|節|王相|空腹|食前|食後|日[一二三再四五]|頓服|宿|男|女')


def time_taboo(txt):
    out = []
    for c in re.split('[。；，]', txt):
        c = c.strip('，、 ')
        if c and KEY.search(c):
            out.append(c)
    return '；'.join(out)


NOTE = re.compile('《|作|一方|無|有|翼|外臺|肘後|集驗|胡洽|姚|深師|崔|范汪|徐|張|仲景|小品|古今錄驗|刪繁')


def drug_names(lines):
    names, notes = [], []
    for t in lines:
        for m in re.finditer(r'（([^（）]*)）', t):
            if NOTE.search(m.group(1)):
                notes.append(m.group(1))
        for x in re.split('[　，、 ]+', strip_paren(t.replace('）', '）　'))):
            if x:
                names.append(x)
    return names, notes


def formulas(T, J, kind):
    """把方剂段聚成条目，按篇起始行为键：{篇起行: [{start,end,name,zhuzhi,ingr,use,fwen,drugs,notes,usage}]}"""
    res = {}
    for j in J:
        for p in j['pian']:
            items, cur, last_zz = [], None, ''
            for n in range(p['start'], p['end'] + 1):
                k, t = kind[n], T[n]
                if k == 'fname' and cur and cur['end'] == n - 1 and not (cur['ingr'] or cur['use'] or cur['fwen']):
                    cur['name'] = t; cur['end'] = n; continue  # 「治…方。」下一行才出方名
                if k in ('fname', 'zhifang', 'youfang'):
                    if cur:
                        items.append(cur)
                    cur = {'start': n, 'end': n, 'name': '', 'zhuzhi': '', 'ingr': [], 'use': [], 'fwen': []}
                    if k == 'fname':
                        cur['name'] = t
                    elif k == 'zhifang':
                        m = re.search(r'方[：:]', t)
                        if m:
                            head, tail = t[:m.start()], t[m.end():]
                        else:
                            head, tail = t.rstrip('。').removesuffix('方'), ''
                        cur['name'] = '（無名方）'; cur['zhuzhi'] = head
                        if tail.strip():
                            cur['fwen'].append(tail.strip())
                        last_zz = head
                    else:
                        body = t[2:].lstrip('　：: ')
                        cur['name'] = '又方'
                        cur['zhuzhi'] = '〔承前〕' + last_zz
                        if body:
                            (cur['ingr'] if is_ingr(body) else cur['fwen']).append(body)
                elif cur and k == 'indic' and cur['end'] == n - 1:
                    cur['zhuzhi'] = t.rstrip('。').removesuffix('方').removesuffix('主之'); cur['end'] = n; last_zz = cur['zhuzhi']
                elif cur and k in ('ingr', 'use', 'fwen') and cur['end'] == n - 1:
                    cur[k].append(t); cur['end'] = n
                else:
                    if cur:
                        items.append(cur); cur = None
                    if k in ('use', 'ingr'):  # 孤立的药味或「上N味」行：方头在论述段内（如「……宜服某方」），单列一条
                        items.append({'start': n, 'end': n, 'name': '（方名見前段論述）', 'zhuzhi': '', 'ingr': [t] if k == 'ingr' else [],
                                      'use': [t] if k == 'use' else [], 'fwen': []})
                    elif k in ('fwen', 'indic'):
                        kind[n] = 'lun'
            if cur:
                items.append(cur)
            for it in items:
                it['drugs'], it['notes'] = drug_names(it['ingr'])
                for u in it['use']:
                    it['notes'] += [m.group(1) for m in re.finditer(r'（([^（）]*)）', u) if NOTE.search(m.group(1))]
                it['usage'] = time_taboo('。'.join(it['use'] + it['fwen']))
            res[p['start']] = items
    return res


if __name__ == '__main__':
    T = load(sys.argv[1]); J = json.load(open(sys.argv[2], encoding='utf8'))
    kind = classify(T, J)
    F = formulas(T, J, kind)
    from collections import Counter
    c = Counter(kind.values()); print(dict(c), sum(c.values()))
    by = Counter()
    for n, k in kind.items():
        by[k] += len(T[n].encode('utf8'))
    print({k: v // 1000 for k, v in by.items()}, 'KB')
    print('formulas', sum(len(v) for v in F.values()))
