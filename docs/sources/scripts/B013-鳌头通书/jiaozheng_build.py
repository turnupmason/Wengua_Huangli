"""B013 S6：从 books/B013/yiwu.md 各表抽出全部核定条，
① 核对条数：每个分篇的原存疑条（按编号主号去重）与知识库 part 存疑清单条数一致，类别只许七类；
② 写机读校正表 data/B013-jiaozheng.json：类别为改·他书／改·本书／改·推法／录文更正的条（原书印误改法；数据本身不改）。
用法（仓库根）：python -X utf8 -P -E docs/sources/scripts/B013-鳌头通书/jiaozheng_build.py"""
import re, json, collections, os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')
Y = os.path.join(ROOT, 'docs', 'sources', 'books', 'B013', 'yiwu.md')
OUT = os.path.join(ROOT, 'docs', 'sources', 'data', 'B013-jiaozheng.json')
CATS = {'改·他书', '改·本书', '改·推法', '不误', '录文更正', '两说', '无从核定'}
WANT = {'Y1': 43, 'Y2': 47, 'Y3': 57, 'Y4': 65, 'Y5-': 163, 'Y6': 57, 'Y7': 30, 'U': 156, 'Y9': 19}
# app 判定会变的条（见 yiwu 第十一节、B013-buqi B13-07～09）
APP = {'Y5T-02', 'Y5T-06', 'Y5T-07', 'Y5T-08', 'Y5T-10', 'Y5T-13', 'Y5T-14', 'Y5T-15', 'Y5T-17', 'Y5T-19', 'Y5T-20', 'Y5T-21', 'Y5T-24', 'Y5T-29',
       'Y5-026', 'T-03e', 'T-04'}
rows = []
for line in open(Y, encoding='utf-8'):
    if not re.match(r'^\| (Y|U|Q|T-)', line): continue
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    cat = next((x for x in c if x in CATS), None)
    assert cat, f'类别不合：{line[:80]}'
    rows.append({'id': c[0], 'cells': c[1:], 'kind': cat})
base = collections.defaultdict(set)
for r in rows:
    i = r['id']
    for k in WANT:
        if i.startswith(k) and not i.startswith('Y5T'):
            base[k].add(re.sub(r'[a-z]$', '', i))
bad = {k: (len(base[k]), n) for k, n in WANT.items() if len(base[k]) != n}
cnt = collections.Counter(r['kind'] for r in rows)
print('核定条（含拆分 a/b、五之二、自检报出）', len(rows), dict(cnt))
print('各分篇原存疑条数核对：', '全合' if not bad else bad)
fix = [{'id': r['id'], 'where': ' ｜ '.join(r['cells'][:-2]), 'kind': r['kind'], 'conclusion': r['cells'][-1], 'app': r['id'] in APP}
       for r in rows if r['kind'] in {'改·他书', '改·本书', '改·推法', '录文更正'}]
# Y5-026 为「正月癸丑忌嫁取」：原印不误（取通娶），但 duizhao 词表需归一，故亦列入
fix += [{'id': r['id'], 'where': ' ｜ '.join(r['cells'][:-2]), 'kind': r['kind'], 'conclusion': r['cells'][-1], 'app': True}
        for r in rows if r['id'] in APP and r['kind'] not in {'改·他书', '改·本书', '改·推法', '录文更正'}]
json.dump({'source': 'B013《鳌头通书大全》疑误核定的机读索引（books/B013/yiwu.md 抽出）；原书印误的改法，数据文件本身照原书不改。',
           'note': 'AI 录入整理；创始人 2026-12-06 授权默认审定。app=true 者采纳后会改变 app 判定，须创始人逐条决定（rules/candidates/B013-buqi.md）。',
           'count': len(fix), 'app_count': sum(f['app'] for f in fix), 'items': fix},
          open(OUT, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
print('jiaozheng 条', len(fix), 'app', sum(f['app'] for f in fix))
