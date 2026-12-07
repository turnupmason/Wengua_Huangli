import sys,json,re
sys.stdout.reconfigure(encoding='utf-8')
T=[json.loads(l) for l in open('tables.jsonl',encoding='utf-8')]
doubts=[l.rstrip('\n') for l in open('doubts.txt',encoding='utf-8') if l.strip()]
mirror=[l.rstrip('\n') for l in open('mirror_out.txt',encoding='utf-8') if l.strip()]
out=[]
out.append("# 七政推步 PDF2 pp.62–122 (range v2_062-122) — 卷四 tables\n")
out.append("All 61 pages in this range are table pages of 卷四 (margin label 「卷四」 on recto pages, 「七政推步」 + leaf number on verso). No prose text pages; no diagrams. Page layout: each page is a grid read right→left; each vertical strip is one row (one 度 of the argument), cells top→bottom are the columns listed below. A table is printed in four 3-宮 blocks (初–二宮, 三–五宮, 六–八宮, 九–十一宮), each block spanning ~4 pages: first page = title + header + 初–5度 (6 rows), then 6–14度, 15–23度 (9 rows each), last page 24–29度 (6 rows, left three strips blank).\n")
out.append("Cell conventions in tables.jsonl: values as printed; 度 is printed only where it changes (or at row 8/19-type restatements), otherwise only 分 — downstream must carry the degree from the row above. 「初度」→0度. Seconds (火星第一 比敷分) are printed as small double-column characters after 分 and transcribed as N分N秒. Where a printed 加減分 (forward difference) disagrees with the printed 加減差 values, the printed values are kept and the case is listed under doubts.\n")
out.append("Verification used: (a) chain check 加減差(r+1) = 加減差(r) ± 加減分(r) on every page (it holds for all but the ~35 cases listed under doubts, and was used to catch misreads); (b) mirror symmetry check: value at argument g equals value at 360°−g (e.g. 七宮d ↔ 四宮(30−d)) for 加減差/比敷分/遠近度 of both planets — the six-宮 halves are printed independently, so mismatches are either print errors or residual misreads. Both scripts' outputs are reproduced at the end.\n")
for t in T:
    p=t['page']
    groups=[]
    for c in t['columns'][1:]:
        g=c.split('/')[0]
        if g not in groups: groups.append(g)
    subs=[]
    for c in t['columns'][1:]:
        s=c.split('/')[1]
        if s not in subs: subs.append(s)
    rows=[r[0] for r in t['rows']]
    out.append(f"## v2 p{p:03d}")
    out.append(f"- 卷{t['juan']}, table **{t['title']}** ({'first page of this 宮-block, title and header printed' if t['part']=='start' else 'continued'}).")
    out.append(f"- Column groups (right→left): {', '.join(groups)}; each with sub-columns {'、'.join(subs)}. Row label column 「宮度」.")
    out.append(f"- Rows: {rows[0]} – {rows[-1]} ({len(rows)} rows). All cells transcribed in tables.jsonl.")
    if t['notes']: out.append(f"- Notes: {t['notes']}")
    pd=[d for d in doubts if re.search(rf'p0?{p}\b',d)]
    if pd:
        out.append("- Doubts on this page:")
        for d in pd: out.append("  "+d)
    out.append("")
out.append("## Doubts (all)\n")
out+=doubts
out.append("\n### Mirror-symmetry mismatches (printed values; value(g) vs value(360°−g); format: table field 宮度= deg min sec vs mirror)\n")
out+=["- "+m for m in mirror]
out.append(open('summary.md',encoding='utf-8').read())
open('pages.md','w',encoding='utf-8').write('\n'.join(out))
print(len(out))
