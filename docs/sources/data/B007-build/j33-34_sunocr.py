# Parse the OCR 太阳到方时刻表 (j34 [4774][4778][4812][4818]) and align with recomputation; prints per-cell report.
import re, sys, itertools
sys.path.insert(0, __file__.rsplit("/",1)[0].rsplit("\\",1)[0])
from importlib import util
spec = util.spec_from_file_location("sun", __file__.replace("j33-34_sunocr.py", "j33-34_sun.py"))
sun = util.module_from_spec(spec); spec.loader.exec_module(sun)
SRC = __file__.replace("notes2", "juan").replace("j33-34_sunocr.py", "j34.txt")
BR = sun.BR; DIRS = sun.DIRS
lines = open(SRC, encoding="utf-8").read().split("\n")
tables = []; cur = None
for ln in lines:
    m = re.match(r"\[(\d+)\] <表", ln)
    if m: cur = {"block": int(m.group(1)), "rows": []}; continue
    if cur is not None:
        if ln.strip() == "</表>": tables.append(cur); cur = None; continue
        cur["rows"].append([c.strip() for c in ln.strip().strip("|").split("|")])
COLS = {4774: ["大寒/小雪", "小寒/大雪", "冬至"], 4778: ["惊蛰/寒露", "雨水/霜降", "立春/立冬"],
        4812: ["谷雨/处暑", "清明/白露", "春分/秋分"], 4818: ["芒种/小暑", "小满/大暑", "立夏/立秋"]}
NOISE = ".,，、:：'\"*•·>~ ;。_()`/\\"
def shi_cands(s):
    s = s.replace("年", "午").replace("胡", "辰")
    b = [c for c in s if c in BR]
    if not b: return None
    ph = "初" if "初" in s else ("正" if "正" in s else None)
    out = []
    for p in ([ph] if ph else ["初", "正"]):
        i = BR.index(b[0])
        out.append((i*120 - 60) % 1440 if p == "初" else (i*120) % 1440)
    return out
def ke_cands(s):
    t = s.strip()
    core = "".join(c for c in t if c not in NOISE)
    if core == "": return [0,1,2,3] if t == "" else [1,2,3]
    if core == "初": return [0]
    if core in ("一",): return [1]
    if core in ("二", "rz"): return [2]
    if core in ("三", "="): return [3]
    return [1, 2]  # dash-like strokes: 一 or 二
DIG = {"0":0,"O":0,"o":0,"〇":0,"()":0,"一":1,"二":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9}
def fen_cands(s):
    t = s.replace("()", "0").replace("。", "0").replace("O", "0").replace("〇", "0")
    core = [c for c in t if c not in NOISE]
    # map dash-likes to '一'
    core = ["一" if c in "—―-" else c for c in core]
    vals = [DIG.get(c) for c in core]
    if vals and all(v is not None for v in vals):
        if len(vals) == 2 and vals[0] in (0, 1):
            v = vals[0]*10 + vals[1]
            if v <= 14: return [v]
        if len(vals) == 1: return [vals[0]] if vals[0] <= 9 else list(range(15))
    return list(range(15))
def cands(c3):
    sh = shi_cands(c3[0]); ke = ke_cands(c3[1]); fe = fen_cands(c3[2])
    if sh is None: return []
    return [(a + k*15 + f) % 1440 for a in sh for k in ke for f in fe]
def fmt(m): return "".join(sun.fmt(m))
def dist(a, b): d = abs(a-b) % 1440; return min(d, 1440-d)
T = sun.table()
def tomin(v):
    name, ke, fen = v
    i = BR.index(name[0]); base = (i*120 - 60) % 1440 if name[1] == "初" else i*120
    return (base + "初一二三".index(ke)*15 + int(fen)) % 1440
result = {}
for tb in tables:
    rows = [r for r in tb["rows"][3:] if any(x for x in r)]
    if tb["block"] == 4778:  # 亥 row lost in OCR (labels run 乾 -> 壬)
        rows.insert(22, [""]*9 + ["亥(缺)"])
    assert len(rows) == 24, (tb["block"], len(rows))
    for ci, col in enumerate(COLS[tb["block"]]):
        res = {}
        for k, r in enumerate(rows):
            raw = r[ci*3: ci*3+3]
            comp = tomin(T[col][DIRS[k]])
            cs = cands(raw)
            best = min(cs, key=lambda m: dist(m, comp)) if cs else None
            res[DIRS[k]] = {"raw": raw, "ocr": " | ".join(raw), "label": r[9] if len(r) > 9 else "", "comp": comp, "best": best, "n": len(set(cs))}
        result[col] = res
def relaxed(raw):
    """OCR-compatible set allowing one 刻 misread (stroke lost/added) or 初/正 swap."""
    out = set(); alt = set()
    legible = [c for c in raw[2] if c in "0O〇一二三四五六七八九—―-"]
    fens = range(15) if len(legible) < 2 else fen_cands(raw[2])  # one stroke legible: minutes unreadable
    for a in (shi_cands(raw[0]) or []): alt |= {a, (a + 60) % 1440, (a - 60) % 1440}
    for a in alt:
        for k in range(4):
            for f in fens: out.add((a + k*15 + f) % 1440)
    return out
def fenmis(v, raw):
    """1 if the last legible minute digit printed disagrees with v's minute digit."""
    ds = [DIG[c] for c in raw[2] if c in DIG and c not in "一"]
    return 0 if not ds else int(ds[-1] != (v % 15) % 10)
def sym(a, b): return dist((a + b) % 1440, 0) <= 1
def blank(raw): return not "".join(raw).strip()
def reconstruct():
    """Per column: the book's own symmetry t(k)+t(25-k) = 24h (+-1 min rounding).
    Pairs 子癸 丑壬 艮亥 寅乾 甲戌 卯辛 乙酉 辰庚 巽申 巳坤 丙未 午丁.
    Choose the symmetric pair needing the fewest OCR corrections (one 刻 stroke or 初/正), then closest to recomputation;
    values must lie within TOL min of the recomputation."""
    TOL = 12
    out = {}
    for col, res in result.items():
        R = {}
        for k in [0] + list(range(2, 13)):
            d1, d2 = DIRS[k], DIRS[(25 - k) % 24]
            A, B = res[d1], res[d2]
            def opts(X):
                if blank(X["raw"]):
                    return [((X["comp"] + e) % 1440, 1) for e in range(-TOL, TOL + 1)]
                strict = set(cands(X["raw"]))
                return [(v, 0 if v in strict else 1) for v in relaxed(X["raw"]) | strict if dist(v, X["comp"]) <= TOL]
            best = None
            for a, pa in opts(A):
                for b, pb in opts(B):
                    if sym(a, b):
                        sc = (pa + pb, fenmis(a, A["raw"]) + fenmis(b, B["raw"]), dist(a, A["comp"]) + dist(b, B["comp"]))
                        if best is None or sc < best[0]: best = (sc, a, b, pa, pb)
            if best is None:
                R[d1] = (A["best"], "unresolved"); R[d2] = (B["best"], "unresolved"); continue
            sc, a, b, pa, pb = best
            tag = lambda X, p: ("supplied" if blank(X["raw"]) else "corrected") if p else "ok"
            st1, st2 = tag(A, pa), tag(B, pb)
            if pa and pb: st1 += "?"; st2 += "?"
            R[d1] = (a, st1); R[d2] = (b, st2)
        out[col] = R
    return out
REC = reconstruct()
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for col, R in REC.items():
        bad = {d: (fmt(v) if v is not None else None, f, result[col][d]["ocr"], fmt(result[col][d]["comp"])) for d, (v, f) in R.items() if f != "ok"}
        print(col, bad)
