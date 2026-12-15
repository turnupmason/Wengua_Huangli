# S3 自检：books/B052/yaodian/ 人工要点每卷都有、每篇都有要点、`## 段号` 都是该卷篇起始段号；统计要点与抽样核对条数。
# 用法：python3 -X utf8 -P -E check_yaodian.py <structure.json> <仓库根>
import json, re, os, glob, sys
J = json.load(open(sys.argv[1], encoding='utf8'))
starts = {j['juan']: {p['start'] for p in j['pian'] if p['title'] != '（卷題與類數）'} for j in J}
seen, bad_all, yd, ck = set(), 0, 0, 0
for f in sorted(glob.glob(os.path.join(sys.argv[2], 'docs/sources/books/B052/yaodian/卷*.md'))):
    txt = open(f, encoding='utf8').read()
    juans = re.findall(r'^# (卷\S+)', txt, re.M)
    seen.update(juans)
    nums = {int(x) for x in re.findall(r'^## (\d+) ', txt, re.M)}
    allst = set().union(*[starts[j] for j in juans if j in starts])
    head, _, chk = txt.partition('## 抽样核对')
    n_chk = len(re.findall(r'^- ', chk, re.M)); n_pt = len(re.findall(r'^- ', head, re.M))
    bad = sorted(nums - allst) + sorted(allst - nums)
    assert '卷旨：' in txt and n_chk >= 10 and not bad, (f, bad, n_chk)
    yd += n_pt; ck += n_chk
miss = set(starts) - seen
assert not miss, miss
print(f'yaodian：卷 {len(seen)}（含卷首）全有；篇 {sum(len(v) for v in starts.values())} 篇均有要点节；要点 {yd} 条；抽样核对 {ck} 条；段号全对')
