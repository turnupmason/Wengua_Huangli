# B033《七政推步》机读数据公用函数：读 JSON、解析格值、按表重建「宮×度」网格。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, os, re

DATA = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..', 'data'))
CN = {'初': 0, '〇': 0, '○': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}


def cnum(s):
    """中文数字（初、一…九十九、一百二十）→ int；阿拉伯数字照转；不认得返回 None。"""
    s = s.strip()
    if re.fullmatch(r'\d+', s):
        return int(s)
    if s in CN:
        return CN[s]
    m = re.fullmatch(r'(?:([一二三四五六七八九])?百)?(?:([一二三四五六七八九])?十)?([一二三四五六七八九])?', s)
    if not m or not s:
        return None
    h = (CN[m.group(1)] if m.group(1) else 1) if '百' in s else 0
    t = (CN[m.group(2)] if m.group(2) else 1) if '十' in s else 0
    return h * 100 + t * 10 + (CN[m.group(3)] if m.group(3) else 0)


def rowdeg(label):
    """行名「初度」「十七度」「17度」「一百二十度」→ int 度。"""
    m = re.match(r'(.+?)度', label or '')
    return cnum(m.group(1)) if m else None


UNITS = [('宮', 108000), ('度', 3600), ('分', 60), ('秒', 1), ('微', 1 / 60)]


def parse(cell):
    """「3宮12度5分20秒」→ {'宮':3,'度':12,'分':5,'秒':20}；某位含「?」或空（「度分」）记 None；无值返回 None。"""
    if not isinstance(cell, str):
        return None
    s = cell.strip().replace('秒分', '秒')
    s = re.sub(r'^[南北]', '', s)
    if not s or not re.search(r'[宮度分秒微]', s):
        return None
    out = {}
    for u, _ in UNITS:
        m = re.search(r'([0-9?]*)' + u, s)
        if m:
            out[u] = int(m.group(1)) if m.group(1).isdigit() else None
    return out or None


def total(p, carry=None):
    """解析结果 → 秒；缺位用 carry（同栏上一格）补度／宮。含 None 返回 None。"""
    if p is None:
        return None
    q = dict(p)
    if carry:
        for u in ('宮', '度'):
            if u not in q and u in carry:
                q[u] = carry[u]
    if any(v is None for v in q.values()):
        return None
    return sum(q.get(u, 0) * w for u, w in UNITS)


def load(name):
    return json.load(open(os.path.join(DATA, 'B033-%s.json' % name), encoding='utf8'))


def table(name, title):
    for t in load(name)['tables']:
        if t['title'] == title:
            return t
    raise KeyError(title)


def grid(t):
    """立成（宮×度）表 → {(宮, 量名): {度: (印本格, pdf, page)}}；量名取栏名最后一段（加減差、加減分、比敷分、遠近度）。"""
    G = {}
    for fr in t['fragments']:
        cols = fr['columns']
        for r in fr['rows']:
            d = rowdeg(r[0])
            for ci in range(1, len(cols)):
                c = cols[ci]
                m = re.match(r'(?:.*?)([初一二三四五六七八九十]+)宮/(.+)$', c)
                if not m:
                    continue
                g = cnum(m.group(1))
                G.setdefault((g, m.group(2)), {})[d] = (r[ci] if ci < len(r) else '', fr['pdf'], fr['page'])
    return G


def series(G, qty, gongs=range(12)):
    """把某量各宮 0–29 度连成 0–359 的序列（秒），按印本省度惯例用上一格补度。返回 [(x, 秒或None, 印本格, pdf, page)]。"""
    out = []; carry = None
    for g in gongs:
        col = G.get((g, qty))
        if not col:
            continue
        for d in range(30):
            if d not in col:
                continue
            cell, pdf, page = col[d]
            p = parse(cell)
            v = total(p, carry)
            if p and all(x is not None for x in p.values()):
                carry = {**(carry or {}), **p}
            out.append((g * 30 + d, v, cell, pdf, page))
    return out


def fmt(sec, unit='分'):
    if sec is None:
        return '?'
    neg = sec < 0; sec = abs(round(sec))
    d, r = divmod(sec, 3600); m, s = divmod(r, 60)
    t = ('%d度' % d if d else '') + '%d分' % m + ('%d秒' % s if unit == '秒' or s else '')
    return ('-' if neg else '') + t


GONG = '初一二三四五六七八九十'


def gname(x):
    g, d = divmod(x, 30)
    gs = '十一' if g == 11 else ('十' if g == 10 else GONG[g])
    return '%s宮%d度' % (gs, d)
