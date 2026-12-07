"""B090 两份六十龙表逐格对勘（汇总盘点用）。

用法：python -I -X utf8 liushilong_duikan.py <docs/sources/data 目录>
- 甲：B090-p041-080.json 的「透地六十龍」——02 段按 p067–p078 推法**推算**（60 龙，支中龙分前后半，共 72 格）。
- 乙：B090-六十龍立成.json——03 段对 p083–p089 立成表**看图照录**（72 列）。
两表按（龙, 节气）配对，比 局、卦、管山宿、持世宿＋七元禽、休门、四吉宫。打印不合处；配对不全或龙不齐则断言失败。
"""
import json, sys, pathlib

D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "docs/sources/data")
NUM = dict(zip("一二三四五六七八九", range(1, 10)), 中=5)
a = json.loads((D / "B090-p041-080.json").read_text(encoding="utf-8"))["透地六十龍"]["表"]
b = json.loads((D / "B090-六十龍立成.json").read_text(encoding="utf-8"))["rows"]

A = {(r["龍"], s["節氣"]): (r, s) for r in a for s in r["所屬"]}
B = {(r["龍"], r["節氣"]): r for r in b}
assert len(a) == 60 and len(A) == 72 and len(B) == 72, (len(a), len(A), len(B))
assert A.keys() == B.keys(), set(A) ^ set(B)

VAR = str.maketrans("无恒", "無恆")  # 两表异体字
short = lambda g: g[0] if "為" in g else g[2:]  # 坎為水→坎；澤水困→困
n = {k: 0 for k in ("局", "卦", "管山宿", "持世七元", "休門", "四吉")}
bad = []
for k, (ra, sa) in A.items():
    rb = B[k]
    chk = {
        "局": sa["局"][0] + str(sa["局"][-1]) == rb["局"][0] + str(NUM[rb["局"][1]]),
        "卦": short(sa["卦"]) == rb["卦"].translate(VAR),
        "管山宿": ra["管山禽"] == rb["管山宿"],
        "持世七元": {sa["持世宿"], sa["七元管局禽"]} == set(rb["持世宿"]),
        "休門": sa["休門宮"] == NUM[rb["休門"]],
        "四吉": NUM[rb["金水日月"]] in sa["四吉宮"],
    }
    for f, ok in chk.items():
        n[f] += ok
        if not ok:
            bad.append((k, f, rb["頁"]))
print("配对 72 格；各栏相合数：", n)
for k, f, p in bad:
    print("不合", k, f, p)
two = [(k, A[k][1]["四吉宮"], B[k]["金水日月"]) for k in A if len(A[k][1]["四吉宮"]) > 1]
print(f"推算四吉有两宫者 {len(two)} 格（立成表只印一宫）")
