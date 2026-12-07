import json, sys, re
t = open(sys.argv[1], encoding='utf-8').read()
G='甲乙丙丁戊己庚辛壬癸'; M='寅卯辰巳午未申酉戌亥子丑'
tab = {}
for line in t.splitlines():
    m = re.match(r'^\| ([甲乙丙丁戊己庚辛壬癸]) \|(.*)\|$', line)
    if m and line.count('|') == 14:
        cells = [c.strip() for c in m.group(2).split('|')]
        tab[m.group(1)] = dict(zip(M, cells))
assert list(tab) == list(G), list(tab)
json.dump({"source":"B080《八字合婚》第五章「正格」，PDF p133–p140（书页 118–125）。AI 逐页看图录入；创始人 2026-12-06 授权默认审定。",
 "rules":["月支本气透干 → 取本气为格","本气不透而透月支他藏 → 取所透者；两神并透取有力无克合者","皆不透 → 较量月内人元，择有力无克合者","比劫不取格，禄刃归外格"],
 "legend":"每格「某干某格」依透出顺序列；〔不透亦取〕＝原文「不透亦可取」；禄、刃＝原文「非在八格之内，详于外格」。",
 "misprints":["戌月「透亥」应为「透戊」","丙子月「透亦可取」应为「不透亦可取」","辛申月「戊偏印」：戊对辛应为正印","壬申月、癸申月「若戊壬皆不透」应为「庚戊」"],
 "table":tab}, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok')
