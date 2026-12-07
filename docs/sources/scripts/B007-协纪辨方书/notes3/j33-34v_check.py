# Check j33-34v.json: row lengths, 60-甲子 order of 葬日忌表, rule fits, sun-table symmetry/monotony/recompute, diff vs repo JSON.
# Run: python -W ignore j33-34v_check.py   (reports, never fixes)
import json, sys, os, importlib.util
sys.stdout.reconfigure(encoding="utf-8")
H = os.path.dirname(os.path.abspath(__file__))
REPO = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-j33-34.json"
spec = importlib.util.spec_from_file_location("sun", os.path.join(H, "..", "notes2", "j33-34_sun.py"))
sun = importlib.util.module_from_spec(spec); spec.loader.exec_module(sun)
V = json.load(open(os.path.join(H, "j33-34v.json"), encoding="utf-8"))
old = {t["table"][:4]: t for t in json.load(open(REPO, encoding="utf-8"))}
G, Z = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
BR, KE = "子丑寅卯辰巳午未申酉戌亥", "初一二三"
NORM = {"胡正": "辰正", "年初": "午初"}
def mins(v):
    if v is None: return None
    t = NORM.get(v[:2], v[:2])
    if len(v) == 4 and v[1] in KE:  # '子一00' : 时 printed without 初/正
        return None
    k, m = v[2], int(v[3:])
    h = BR.index(t[0]) * 2 + (-1 if t[1] == "初" else 0)
    return ((h % 24) * 60 + KE.index(k) * 15 + m) % 1440
def fmt(m):
    a, b, c = sun.fmt(m); return a + b + c
bad = 0
# --- 葬日忌表 ---
Z60 = V["葬日纳音克化命而地支相冲"]["rows"]
assert len(Z60) == 60, len(Z60)
NAYIN = "金金火火木木土土金金火火水水土土金金木木水水土土火火木木水水金金火火土土木木水水金金火火木木土土金金火火水水土土金金木木水水"  # unused placeholder guard
NY = {}
names = ["海中金","炉中火","大林木","路旁土","剑锋金","山头火","涧下水","城头土","白蜡金","杨柳木","泉中水","屋上土","霹雳火","松柏木","长流水","砂中金","山下火","平地木","壁上土","金箔金","覆灯火","天河水","大驿土","钗钏金","桑柘木","大溪水","沙中土","天上火","石榴木","大海水"]
for i, j in enumerate(JZ): NY[j] = names[i // 2][-1]
KE5 = {"金": "木", "木": "土", "土": "水", "水": "火", "火": "金"}
CH = {Z[i]: Z[(i + 6) % 12] for i in range(12)}
for i, (k, r) in enumerate(Z60.items()):
    if r["命_printed"] != JZ[i]:
        print(f"[葬日忌] 第{i+1}格 印「{r['命_printed']}忌{r['忌_printed']}」：命干支不合60甲子序（应 {JZ[i]}）"); bad += 1
    m, d = JZ[i], r["忌_printed"]
    ok = d in NY and CH[m[1]] == d[1] and KE5[NY[d]] == NY[m]
    if not ok:
        fit = [g + CH[m[1]] for g in G if (g + CH[m[1]]) in NY and KE5[NY[g + CH[m[1]]]] == NY[m]]
        print(f"[葬日忌] {m} 印忌「{d}」不合规则（地支冲且纳音克命）；合规则者：{fit}"); bad += 1
# --- 太阳到方时刻表 ---
T = V["太阳到方时刻表"]; cols, rows = T["cols"], T["rows"]
D = sun.DIRS
for d in D:
    if len(rows[d]) != len(cols): print("row length", d, len(rows[d])); bad += 1
REC = sun.table()
oldT = old["太阳到方"]["rows"]
diffs = []
for ci, c in enumerate(cols):
    col = [rows[d][ci] for d in D]
    mm = [mins(v) for v in col]
    # symmetry t(k)+t(25-k) = 24h
    for k in range(13):
        a, b = k, (25 - k) % 24
        if a > b: continue
        if mm[a] is None or mm[b] is None: continue
        s = (mm[a] + mm[b]) % 1440
        dev = min(s, 1440 - s)
        if dev > 2:
            print(f"[对称] {c} {D[a]}{col[a]} + {D[b]}{col[b]} = 24h{'+' if s < 720 else '-'}{dev}分"); bad += 1
    # monotony (cyclic, starting at 子)
    seq = [(m - mm[0]) % 1440 for m in mm if m is not None]
    for x, y, da, db in zip(seq, seq[1:], [d for d, m in zip(D, mm) if m is not None], [d for d, m in zip(D, mm) if m is not None][1:]):
        if y <= x: print(f"[时序] {c} {da}→{db} 不递增"); bad += 1
    for k, d in enumerate(D):
        v = col[k]; rc = "".join(REC[c][d]); rm = mins(v)
        dv = None if rm is None else ((rm - mins(rc) + 720) % 1440 - 720)
        o = oldT[d].get(c, {})
        diffs.append((c, d, v, o.get("value"), o.get("status"), rc, dv))
json.dump([dict(zip(["col", "dir", "image", "repo_value", "repo_status", "recomputed", "image_minus_recomputed_min"], x)) for x in diffs],
          open(os.path.join(H, "j33-34v_suncmp.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("--- image vs repo value (cells that differ) ---")
nd = 0
for c, d, v, ov, st, rc, dv in diffs:
    vn = None if v is None else NORM.get(v[:2], v[:2]) + v[2:]
    if vn != ov:
        nd += 1; print(f"{c}\t{d}\t图={v}\t库={ov}({st})\t复算={rc}\t图-复算={dv}")
print("differing cells:", nd)
print("--- image cells off recompute by >5 min ---")
for c, d, v, ov, st, rc, dv in diffs:
    if dv is not None and abs(dv) > 5: print(f"{c}\t{d}\t图={v}\t复算={rc}\t差={dv}")
print("violations:", bad)
