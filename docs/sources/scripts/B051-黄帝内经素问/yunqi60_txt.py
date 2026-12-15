# B051-yunqi-60.json（六十年运气表，非通用 rows 格式）→ 同名 .txt 人读版。
# 用法：python3 -X utf8 -P -E yunqi60_txt.py <B051-yunqi-60.json>
import json, sys
p = sys.argv[1]; d = json.load(open(p, encoding='utf8'))
L = [f"# {d['title']}", f"# 来源：{d['source']}", '# AI 录入整理；创始人 2026-12-06 授权默认审定', '# 只作历史文献整理，不作医疗、用药建议。',
     f"# 推法：{d['method']}", '# 机读版 B051-yunqi-60.json；生成脚本 docs/sources/scripts/B051-黄帝内经素问/yunqi60_txt.py', '',
     '干支｜公历例｜中运（太少·纪名·先后天）｜平气同正｜司天｜在泉｜司天左右间｜在泉左右间｜客气六步（客/主·生克·从逆）｜主运｜客运｜五步运原文｜同化｜胜复灾宫｜正化原文｜交司刻（六步起止）｜原文段']
for y in d['years']:
    dy = y['dayun']; jq = y['jianqi']
    L.append('｜'.join([
        y['ganzhi'], '、'.join(map(str, y['gregorian_example'])),
        f"{dy['wuxing']}运{dy['taiguo_buji']}·{dy['yin']}·{dy['ji']}·{dy['xiantian_houtian']}",
        '、'.join(y['tongzheng_text']) or '—', y['sitian'], y['zaiquan'],
        f"左{jq['sitian_zuo']} 右{jq['sitian_you']}", f"左{jq['zaiquan_zuo']} 右{jq['zaiquan_you']}",
        '；'.join(f"{k['step']}{k['keqi']}/{k['zhuqi']}·{k['ke_to_zhu']}{('·' + k['note']) if k['note'] else ''}" for k in y['kezhu']),
        ' '.join(y['zhuyun']), ' '.join(y['keyun']), y['wubuyun_text'],
        '、'.join(y['tonghua']) or '—',
        (f"{y['xieqihua']['shengfu']}·災{y['xieqihua']['zaigong']}宮" if y['xieqihua'] else '—'),
        ' '.join(y['zhenghua_text']),
        '；'.join(f"{j['step']}{j['start']}–{j['end']}" for j in y['jiaosi_ke']), str(y['source_line'])]))
for n in d['notes']: L.append('注：' + n)
open(p[:-5] + '.txt', 'w', encoding='utf8', newline='\n').write('\n'.join(L) + '\n')
print('txt', p[:-5] + '.txt', len(d['years']), 'years')
