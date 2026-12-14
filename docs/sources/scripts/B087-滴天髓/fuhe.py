"""01、02 段 323 条自动标注的逐条人工复核结果入库，并回写统一标注表。
用法（仓库根）：
  python3 -X utf8 docs/sources/scripts/B087-滴天髓/fuhe.py build <复核 jsonl 目录>   # 由 out_pack01a/01b/02a/02b.jsonl 生成 data/B087-mingli-fuhe.json
  python3 -X utf8 docs/sources/scripts/B087-滴天髓/fuhe.py apply                    # 把复核结果与阐微本命例核对（data/B087-chanwei-mingli.json，若有）写回 data/B087-mingli-biaozhu.json
复核口径：读电子本该造全部评语，yong_wx 只在任氏明言用／喜（作用神）／取某神时填；verdict：对＝自动标注无误，补＝原空、据原文补，改＝自动标注有误已改。"""
import json, glob, sys, os, collections
D = 'docs/sources/data'
cmd = sys.argv[1]
if cmd == 'build':
    R = [json.loads(l) for f in sorted(glob.glob(os.path.join(sys.argv[2], 'out_pack0*.jsonl'))) for l in open(f, encoding='utf8') if l.strip()]
    ids = [r['id'] for r in R]
    assert len(ids) == len(set(ids)) == 323, len(ids)
    out = {'source': {'title': '滴天髓（任铁樵《滴天髓阐微》）01、02 段命例自动标注逐条人工复核', 'ledger': 'B087'},
           'note': '对象：B087-mingli-biaozhu.json 中 method=auto 的 323 条（01 段 130、02 段 193）。逐条读电子本该造全部任氏评语后定：yong_wx 用神五行（任氏明言用、喜作用神、取某神时才填）、wangshuai 旺衰档、geju 格局名（原文点名时）、src 所据原句；verdict 对／补／改，note 为复核说明；pillars_ok 为四柱与评语自洽。整理者标注，不是原书字段。AI 录入整理；创始人 2026-12-06 授权默认审定。',
           'stat': dict(collections.Counter(r['verdict'] for r in R)),
           'items': [{k: r[k] for k in ('id', 'rizhu', 'yong_wx', 'wangshuai', 'geju', 'src', 'verdict', 'note', 'pillars_ok', 'pillars_note')} for r in R]}
    json.dump(out, open(f'{D}/B087-mingli-fuhe.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('fuhe', out['stat'])
elif cmd == 'apply':
    P = f'{D}/B087-mingli-biaozhu.json'
    B = json.load(open(P, encoding='utf8'))
    F = {r['id']: r for r in json.load(open(f'{D}/B087-mingli-fuhe.json', encoding='utf8'))['items']}
    CW = {}
    if os.path.exists(f'{D}/B087-chanwei-mingli.json'):
        CW = {r['id']: r for r in json.load(open(f'{D}/B087-chanwei-mingli.json', encoding='utf8'))['items']}
    n = 0
    for it in B['items']:
        r = F.get(it['id'])
        if r:
            assert it['method'] in ('auto', 'review'), it['id']
            it['yong_wx'], it['wangshuai'] = r['yong_wx'], r['wangshuai']
            if r['src']:
                it['src'] = r['src']
            it['method'] = 'review'
            it['review'] = {k: r[k] for k in ('verdict', 'note', 'geju') if r[k]}
            n += 1
        c = CW.get(it['id'])
        if c and not c['same']:
            it['chanwei'] = f"扫描页 {c['scan']}：四柱 {' '.join(c['scan_pillars'])}；大运 {' '.join(c['scan_luck'])}（{c['diff']}）"
        elif 'chanwei' in it:
            del it['chanwei']
    assert n == 323, n
    st = {}
    for s in ('01', '02', '03'):
        xs = [i for i in B['items'] if i['seg'] == s]
        st[s] = {'条数': len(xs), '用神五行已标': sum(1 for i in xs if i['yong_wx']), '旺衰档已标': sum(1 for i in xs if i['wangshuai'])}
    B['stat'] = st
    B['note'] = ('回归测试索引：三段命例的四柱、大运与统一标注（yong_wx 用神五行、wangshuai 旺衰档：旺极／偏旺／中和／偏弱／衰极）。'
                 'method：hand＝03 段逐条人工标注；review＝01、02 段先自动抽取、再逐条人工复核（复核结论在 review，明细见 B087-mingli-fuhe.json）；table＝01 段衰旺篇稿中明列；none＝原注举例。'
                 '空串＝原文未明言，不是无用神。src 为所据短语。chanwei＝与阐微扫描本（1947 大东书局本）核对不同之处（扫描本为准，明细见 B087-chanwei-mingli.json）。'
                 '整理者标注，不是原书字段。AI 录入整理；创始人 2026-12-06 授权默认审定。')
    json.dump(B, open(P, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('apply', n, st, 'chanwei 不同', sum(1 for i in B['items'] if 'chanwei' in i))
