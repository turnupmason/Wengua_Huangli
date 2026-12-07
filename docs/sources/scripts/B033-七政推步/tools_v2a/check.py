import json, re, sys
sys.stdout.reconfigure(encoding="utf-8")
from collections import defaultdict
frs = [json.loads(l) for l in open(sys.argv[1], encoding="utf-8")]
# group into tables by title, and into column-sets by columns tuple
tabs = defaultdict(list)
for f in frs:
    for r in f["rows"]:
        tabs[(f["title"], tuple(f["columns"]))].append((f["page"], r))
def parse(cell, lastdeg):
    m = re.fullmatch(r"(?:(\d+)度)?(\d+)分", cell)
    if not m: return None, lastdeg
    d = int(m.group(1)) if m.group(1) else lastdeg
    return d*60+int(m.group(2)), d
for (title, cols), rows in tabs.items():
    ncol = len(cols)
    series = {c: [] for c in range(1, ncol)}
    for c in range(1, ncol):
        lastdeg = 0
        for p, r in rows:
            v, lastdeg = parse(r[c], lastdeg)
            series[c].append((p, r[0], v))
    for c in range(1, ncol, 3):
        cha = series[c]; fen = series[c+1]
        for i in range(len(cha)-1):
            a, b = cha[i][2], cha[i+1][2]
            if a is None or b is None: continue
            d = abs(b-a)
            if d != fen[i][2]:
                print(f"{title} {cols[c]} p{cha[i][0]} {cha[i][1]}->{cha[i+1][1]}: diff {d} vs 加減分 {fen[i][2]}  ({a//60}:{a%60:02d} -> {b//60}:{b%60:02d})")
    for c in range(3, ncol, 3):
        s = series[c]
        for i in range(1, len(s)-1):
            a, b, cc = s[i-1][2], s[i][2], s[i+1][2]
            if None in (a, b, cc): continue
            if (b-a)*(cc-b) < 0 and abs(b-a)+abs(cc-b) > 1:
                print(f"{title} {cols[c]} p{s[i][0]} {s[i][1]}: non-monotone {a}->{b}->{cc}")
            if abs(b-a) > 6 or abs(cc-b) > 6:
                print(f"{title} {cols[c]} p{s[i][0]} {s[i][1]}: jump {a}->{b}->{cc}")
