# B008 按 books/B008/yiwu.md 的核定结论修正机读数据（幂等，可重跑）。旧生成脚本在 scripts/B013-B008-B069等-鳌头考原乌兔/b008/（gen1–4.py），
# 重跑旧脚本后必须再跑本脚本。用法（仓库根目录）：python -X utf8 -P -E docs/sources/scripts/B008-御定星历考原/patch_data.py
import json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
P = lambda n: os.path.join(ROOT, 'docs/sources/data', n)
ys = json.load(open(P('B008-yueshen.json'), encoding='utf8'))
for e in ys['monthly']:
    if e['name'] == '复日':  # Y19：历例「正七月甲庚」是并举，按曹说「本建所寄之干」与《地理新书》分读，一月一干
        e['months'] = list('甲乙戊丙丁己庚辛戊壬癸己')
        e['kind'] = '干'
        e['liyi_text'] = '正七月甲庚、二八月乙辛、四十月丙壬、五十一月丁癸、三九六十二月戊己（并举写法）'
        e.pop('variant', None)
        e['note'] = '历例并举句按曹震圭「本建之辰与所遇之干同」分读：正甲二乙三戊四丙五丁六己七庚八辛九戊十壬十一癸十二己，与所引《地理新书》同（yiwu.md Y19）'
json.dump(ys, open(P('B008-yueshen.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
yo = json.load(open(P('B008-yongshi.json'), encoding='utf8'))
for e in yo['items']:
    if e['name'] == '修宫室':  # 段 737「修造动土并忌土符土府地囊土王用事后竖柱上梁并忌天火大杀」：后两组是细目，旧录把它们拆散到顶层（yiwu Y39）
        e['ji'] = ['四废', '五墓', '天刑', '朱雀', '白虎', '元武', '勾陈', '天牢', '建', '破', '平', '收', '（修造动土）土符、土府、地囊、土王用事后', '（竖柱上梁）天火、大杀']
json.dump(yo, open(P('B008-yongshi.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
rs = json.load(open(P('B008-rishen.json'), encoding='utf8'))
rb = rs['renshen']['by_lunar_day']
rb['19'] = '足（阳明；原文「十九日在阳明分」脱部位，据协纪卷三十五补，yiwu Y29）'
rb['22'] = '足外踝（少阳；原文作「少阳明」，衍明，yiwu Y29）'
json.dump(rs, open(P('B008-rishen.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('patched 复日、修宫室忌项分组、人神十九日二十二日')
