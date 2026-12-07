import json
fr=[json.loads(l) for l in open('tables.jsonl',encoding='utf-8')]
out=["# PDF 3 (v3), pages 1–73 — 七政推步 卷五 (四庫全書本)\n",
"Conventions: tables run right→left in the original; JSON columns are listed in reading order (first = row label column 宮度). Each table page shows 3 宮 groups (rows) × up to 9 度 rows (columns) in the original; in tables.jsonl each 度 is one row. Cells copied as printed; in the planet tables the degree part (度) is printed only where it changes or at a page/宮 start, so a bare `NN分` inherits the last printed 度 in that column (no implied degrees were filled in). Seconds in the Moon table are printed as small double-line characters.\n"]
out.append("## v3 p001\nFront cover of the volume (blue cloth). Title label: 「四庫全書」, small text 「子部」. No other content.\n")
for f in fr:
    p=f['page']; rows=f['rows']; cols=f['columns']
    groups=sorted({c.split('/')[0] for c in cols[1:]},key=lambda s:cols.index(next(c for c in cols if c.startswith(s))))
    s=f"## v3 p{p:03d}\n卷五 table 《{f['title']}》 ({'start' if f['part']=='start' else 'continued'}); 宮 groups: {', '.join(groups)}; rows {rows[0][0]}–{rows[-1][0]} ({len(rows)} rows)."
    if p==2: s+=" Page head: 「欽定四庫全書」 / 「七政推步卷五」 / 「明 貝琳 編」, then table title 「金星第一加減比敷立成」. Header: 小輪心宮度 (row-label column), each 宮 subdivided 加減差 / 加減分 / 比敷分."
    if f['notes']: s+=" Notes: "+f['notes']
    out.append(s+"\n")
open('pages_body.md','w',encoding='utf-8').write('\n'.join(out))
print(len(out))
