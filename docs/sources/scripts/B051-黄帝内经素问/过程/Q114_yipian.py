# 创始人 2026-12-14 D-0028 Q114 选 A：遗篇以 yipian-* 新表为准；早期五份表留 docs 作底稿、不进典籍频道。
# 做三件事：五份旧表 json 加 _meta（首键）并重出同名 .txt（table_txt.py 把 _meta 写在首行）；知识库 12a、12b 文件头改指 yipian-*。
# 频道排除在 apps/huangli/server/knowledge.ts 的 HIDDEN_DATA。用法（仓库根）：python3 -X utf8 -P -E <本脚本>
import json, os, subprocess, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEW = {
    'shengjiang': ['yipian-shengtian', 'yipian-jiangdi', 'yipian-shengjiang-ci'],
    'qianzheng-tuiwei': ['yipian-qianzheng', 'yipian-tuiwei'],
    'gangrou-shishou': ['yipian-gangrou'],
    'shishou-shigui': ['yipian-shigui'],
    'shier-guan-ci': ['yipian-shierguan'],
}
for old, new in NEW.items():
    p = f'docs/sources/data/B051-{old}.json'
    d = json.load(open(p, encoding='utf8'))
    d.pop('_meta', None)
    meta = '已由 ' + '、'.join(f'B051-{n}' for n in new) + ' 取代；本表只作底稿留在 docs，不进典籍频道（创始人 2026-12-14 D-0028 Q114）'
    d = {'_meta': meta, **d}
    open(p, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1))
    subprocess.run([sys.executable, '-X', 'utf8', '-P', '-E', os.path.join(D, 'table_txt.py'), p], check=True)

K = 'docs/knowledge/yunqi/B051/'
jobs = {
    '12a-卷二十一-刺法本病.md': [(
        '> （注：另有先出的旧表 `B051-shengjiang.json`（段 475–476、494–506）、`B051-qianzheng-tuiwei.json`（段 478–479、507–508）、`B051-gangrou-shishou.json`（段 480–486、510–515）、`B051-shishou-shigui.json`（段 489、516）、`B051-shier-guan-ci.json`（段 490）收同一内容，与新表并存；新表另起 `yipian-` 前缀，补了推法互核。）',
        '> （注：遗篇各表以上列 `yipian-*` 为准；早先另起的同内容旧表已由它们取代，只作底稿留在 docs。）')],
    '12b-卷二十一-刺法本病.md': [(
        '；先出的旧表 `B051-shengjiang.json`（段 494–506）、`B051-qianzheng-tuiwei.json`（段 507–508）、`B051-gangrou-shishou.json`（段 510–515）、`B051-shishou-shigui.json`（段 516）收同一内容，与新表并存。',
        '；以上 `yipian-*` 为准（早先同内容的旧表已由它们取代，只作底稿）。')],
}
for fn, reps in jobs.items():
    p = K + fn; s = open(p, encoding='utf8').read()
    for a, b in reps:
        if b in s:
            continue
        assert s.count(a) == 1, (fn, a[:40])
        s = s.replace(a, b)
    open(p, 'w', encoding='utf8').write(s)
    print('kb', fn)
