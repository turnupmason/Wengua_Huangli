EVMAP = {
    '浴蚕吉日': 'yangcan', '出蚕吉日': 'yangcan', '安蚕架吉日': 'yangcan', '经络吉日': 'anji', '裁衣合帐吉日': 'caiyi',
    '安床设帐吉日': 'anchuang', '种栽吉日': 'zaizhong', '浸谷吉日': 'jingu', '下秧吉日': 'xiayang', '造曲饼药吉日': 'zaojiu',
    '造酒醋酱': 'zaojiu', '开沟渠吉日': 'kaigou', '开池塘吉日': 'kaitang', '动土吉日': 'dongtu', '填基吉日': 'pingji',
    '起工架马': 'jiama', '定磉扇架吉日': 'dingsang', '上梁吉日': 'shangliang', '起造竖柱上梁吉日——竖造吉日': 'xiuzao',
    '大偷修吉日': 'xiuzao', '盖屋吉日': 'gaiwu', '造门吉日': 'anmen', '入宅吉日': 'banjia', '作灶吉日': 'anzao',
    '祭祀灶神吉日': 'jizao', '修厨吉日': 'xiuchu', '安修碓磨': 'andui', '造仓吉日': 'cangku', '修仓吉日': 'cangku',
    '修作仓库吉日': 'cangku', '入仓开库吉日': 'rucang', '作厕吉日': 'zuoce', '修井杂忌': 'chuanjing', '穿井导泉': 'chuanjing',
    '开井吉日': 'chuanjing', '作牛栏吉日': 'niulan', '买牛吉日': 'maoniu', '买马吉日': 'maima', '造作马枋': 'majiu',
    '造作猪栏': 'zhujuan', '买猪吉日': 'maizhu', '鸡鹅鸭栖': 'qinshe', '买鸡鹅鸭吉日': 'maiqin', '取猫吉日': 'namao',
    '取犬吉日': 'naquan', '开神佛光吉日': 'kaiguang', '绘真行乐': 'xiezhen', '祈福吉日': 'qifu', '求医疗病': 'qiuyi',
}
mon['逐月竖柱上梁吉日']['月']['二']['小字另列']=['辛亥','甲申','丙寅','甲寅','丁亥','丁丑','己丑','戊寅','丁未']
mon['逐月竖柱上梁吉日']['月']['二']['小字注']='己、丁、癸日宜甲戌、庚命吉；天伤贵可化（字小存疑）'
for k, e in t.items():
    if isinstance(e, dict) and EVMAP.get(k):
        e['现行入口'] = EVMAP[k]
out = {'source': SRC,
       'pages': '书页 195–307（0 起算 PDF 页 97–153）；按目录属卷四「营造与居家」（书口 195–262 印卷之三，263 起卷之四）',
       'note': NOTE, '通用吉日': t, '逐月吉日': mon}
json.dump(out, open(os.path.join(R, 'B013-v4-jiri.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sh = {}
drop = {'寅日', '辰日', '午日', '申日', '戌日', '卯日', '巳日', '酉日', '亥日', '三合月日', '社典吉', '鼓乐吉', '香火吉',
        '礼拜吉', '神符吉', '文疏吉', '弟子吉', '鞭笏吉', '尊主吉', '香炉吉'}
for k, v in par['shensha'].items():
    if k in drop:
        continue
    rows = sh.setdefault(k.replace('*', ''), [])
    for x in v:
        rows.append({'页': x['页'], '正至十二': x['值'], **({'注': x['注']} if '注' in x else {})})
VAR = {
    '天贼': '本书多数表作「辰酉寅未子巳戌卯申丑午亥」（通书排法）；书页 240 起工凶日表作「丑子亥戌酉申未午巳辰卯寅」（协纪排法）',
    '地贼': '书页 196–274 多作「子子亥戌酉午午午巳辰卯子」；书页 254 入宅表、261 灶表作「丑子亥戌酉申未午巳辰卯寅」，261 页钟义明按语称依《剋择讲义》订正',
    '天火': '多作「子卯午酉」循环；书页 206 种莳表、260 灶表作「子午卯酉」循环（260 经钟氏订正）',
    '小耗': '书页 273 牛栏表一行作「巳午未…」（与他表差一月）',
    '大耗': '书页 273 牛栏表一行作「午未申…」（与他表差一月）',
}
out2 = {'source': SRC, 'pages': '书页 196–307',
        'note': NOTE + ' 本文件收各用事凶日／吉神逐月表（正月至十二月 12 字），同名表在多页出现者逐页保留以便核异。',
        '异文说明': VAR, '逐月神煞': sh}
json.dump(out2, open(os.path.join(R, 'B013-v4-shensha.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(t), len(mon), len(sh))
