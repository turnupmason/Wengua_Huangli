import json, sys
sys.stdout.reconfigure(encoding="utf-8")
d = sys.argv[1]
frs = {json.loads(l)["page"]: json.loads(l) for l in open(d+"/tables.jsonl", encoding="utf-8")}
doubts = open(d+"/doubts.txt", encoding="utf-8").read()
out = ["# PDF 2, pages 1–61 (v2_001-061)\n",
"Source: 四庫全書本《七政推步》(明 貝琳編). This range = cover; **PDF 2 begins directly with 卷三** (no 卷二 material in this range, contrary to the expected layout); all of 卷三 (太陰 two tables, 土星 two tables), the 卷四/卷五 front leaf, and the first three pages of 卷四 (木星第一加減比敷立成, rows 初度–二十度 of 初宮–二宮).\n",
"Conventions in tables.jsonl: columns listed right→left as printed; first column = row argument (度). Degree part of a cell is printed only when it changes (and at page tops / 初度); cells such as \"57分\" inherit the degree of the cell above in the same column. Printed 「初度○分」 → \"0度0分\"; 「○分」 → \"0分\". Cells where the scribe left the minute numeral blank (「三度 分」) are recorded as \"3度0分\" and noted per page.\n"]
for p in range(1, 62):
    out.append(f"## v2 p{p:03d}")
    if p == 1:
        out.append("Blue silk front cover of the volume: title slip 「四庫全書」, small 「子部」. No text otherwise.\n"); continue
    if p == 58:
        out.append("Front leaf of a new fascicle: framed title 「欽定四庫全書 子部 七政推步卷四 卷五」 (卷 numbers 四/五 in small type). Collation credits: 詳校官欽天監博士臣何元浩；靈臺郎臣倪廷梅覆勘；總校官知縣臣繆琪；校對官主事臣郭長發；謄錄監生臣施華. No table.\n"); continue
    f = frs[p]
    rows = f["rows"]
    out.append(f"卷{f['juan']} — table **{f['title']}** ({'start' if f['part']=='start' else 'continued'}). Columns: {' | '.join(f['columns'])}. Rows {rows[0][0]}–{rows[-1][0]} ({len(rows)} rows × {len(f['columns'])} cols).")
    if p == 2:
        out.append("Page head: 「欽定四庫全書」「七政推步卷三」「明 貝琳 編」, then title 太陰經度第一加減比敷立成 with header 加倍相 / 離宮度 / 加減差 加減分 比敷分 ×3.")
    if f["notes"]: out.append("Notes: " + f["notes"])
    ds = [l for l in doubts.splitlines() if l.startswith(f"p{p} ") or l.startswith(f"p{p}–")]
    if ds: out.append("Doubts: " + " / ".join(ds))
    out.append("")
out.append("## Doubts (all)\n")
out.append(doubts)
out.append("""
## Summary

Tables (all 10 data columns: 3 宮 groups × [加減差, 加減分, 3rd column] + row argument 0–29°; each 宮-triple spans 4 pages: rows 0–5, 6–14, 15–23, 24–29):

| Table | 卷 | Pages | Arg. header / group header | 宮 covered | Rows |
|---|---|---|---|---|---|
| 太陰經度第一加減比敷立成 | 3 | 2–9 | 離宮度 / 加倍相 | 六–十一宮 only (no 初–五宮 printed) | 60 (2×30) |
| 太陰經度第二加減遠近立成 | 3 | 10–25 | 定宮度 / 本輪行 | 初–十一宮 | 120 (4×30) |
| 土星第一加減比敷立成 | 3 | 26–41 | 宮度 / 小輪心 | 初–十一宮 | 120 |
| 土星第二加減遠近立成 | 3 | 42–57 | 宮度 / 自行定 | 初–十一宮 | 120 |
| 木星第一加減比敷立成 (start) | 4 | 59–61 | 宮度 / 小輪心 | 初–二宮, rows 0–20 only (continues p62+) | 21 |

Total table rows written: 441 (59 page fragments).

Text sections: none in this range besides page heads (卷三 head p2; 卷四 head p59 「七政推步卷四 明 貝琳 編」), the end-of-卷三 line 「七政推步卷三」 on p57, and the collation credits on p58.

Relevance:
- 月 (太陰): both lunar equation tables are here. 第一 table (arg 離宮度 = double elongation 加倍相, 宮 6–11 i.e. 180°–359°): 加減差 max 12°31′ near 八宮 4–8° (a correction tabulated against the doubled elongation; interpretation not verified), 比敷分 = interpolation coefficient (60→0). 第二 table (arg 定宮度, group 本輪行 = anomaly on the epicycle): 加減差 max ≈4°50′ at 三宮 (lunar equation of centre), 遠近度 max ≈2°30′ (distance correction used with 比敷分).
- 土星: 第一 table (小輪心 = centre of small epicycle / mean anomaly): 加減差 max ≈6°19′ at 三宮, 比敷分 0→60→0. 第二 table (自行定 = anomaly of commutation): 加減差 max ≈5°40′ near 三宮, 遠近度 max ≈0°42′.
- 木星: start of 第一 table only.
- 日、金、水、火 and the remaining 木星 tables: not in this range (日 presumably in 卷二, PDF1; others later in 卷四/五).
- 計都/羅睺/月孛/紫氣: do not appear in this range.
- 交食, 二十八宿/宿度, 凌犯, star catalog, 晝夜時: do not appear in this range.
""")
open(d+"/pages.md", "w", encoding="utf-8").write("\n".join(out))
