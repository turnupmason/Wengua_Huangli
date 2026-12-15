"""B012 机读表人读版：每个 docs/sources/data/B012-*.json 生成同名 .txt（逐表、逐行，按语与原印附在行下）。
用法：python3 -X utf8 -P -E s4_txt.py"""
import json, os, glob
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
D = os.path.join(ROOT, 'docs', 'sources', 'data')
n = 0
for f in sorted(glob.glob(os.path.join(D, 'B012-*.json'))):
    d = json.load(open(f, encoding='utf8'))
    out = [f"# {d['_source']}", f"# {d['_review']}；机读版 {os.path.basename(f)}；生成脚本 docs/sources/scripts/B012-永宁通书/s4_txt.py", f"# 说明：{d['_note']}", '']
    for t in d['tables']:
        where = '、'.join(map(str, t.get('pages', []))) or t.get('docx_pages', '')
        out.append(f"## {t['title']}（书页 {where}）" + (f"　图 {'、'.join(t['images'])}" if t.get('images') else ''))
        out.append(f"  读法：{t['axis']}")
        out.append('  列：' + '｜'.join(t['columns']))
        for r in t['rows']:
            out.append(f"  {r['name']}：" + '｜'.join(r['cells']) + (f"　（PDF p{r['pdf_page']}）" if r.get('pdf_page') else ''))
            if r.get('printed_name'):
                out.append(f"      原印日序：{r['printed_name']}；{r['an_name']}")
            for k, v in (r.get('printed') or {}).items():
                out.append(f"      〔{k}〕原印「{v}」")
            for k, v in (r.get('an') or {}).items():
                out.append(f"      〔{k}〕{v}")
            if r.get('src'):
                out.append(f"      来源：{r['src']}")
        out.append('')
    open(f[:-5] + '.txt', 'w', encoding='utf8').write('\n'.join(out))
    n += 1
print(n, 'txt written')
