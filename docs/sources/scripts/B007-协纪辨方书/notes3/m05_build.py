# Build m05.json: OCR draft (B007-yuebiao.json months["5"]) + corrections read from 下册 PDF p028-p047 images.
import json
REPO = 'D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258'
D = json.load(open(REPO + '/docs/sources/data/B007-yuebiao.json', encoding='utf8'))['months']['5']['日']
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
J = lambda s: s.split('、') if s else []

def ins(lst, after, item):  # insert item after `after` (None = front)
    lst.insert(0 if after is None else lst.index(after) + 1, item)

# printed headers that differ from 纳音/日体/建除 推算
HEAD = {'甲申': '甲申井泉水伐满日', '乙酉': '乙酉井泉水伐平日', '乙卯': '乙卯大溪水专取日', '丙辰': '丙辰沙中土宝闭日'}
# days missing from / garbled in the draft: full transcription from image
FULL = {
 '丁巳': dict(ji=J('王日、玉宇'), xiong=J('游祸、血支、复日、重日、玄武'), yi=J('裁衣、筑堤防、补垣塞穴'),
   ji_shi=J('祈福、求嗣、上册受封、上表章、袭爵受封、会亲友、出行、上官赴任、临政亲民、结婚姻、纳采问名、嫁娶、进人口、移徙、安床、解除、剃头、求医疗病、疗目、针刺、修造动土、竖柱上梁、开市、开仓库出货财、修置产室、开渠穿井、破土、安葬、启攒')),
 '辛酉': dict(ji=J('月德合、民日、敬安、除神、明堂、鸣吠'), xiong=J('天罡、死神、天吏、致死、天贼、五离'),
   yi=J('祭祀、沐浴、剃头、整手足甲、扫舍宇、修饰垣墙、平治道涂'),
   ji_shi=J('会亲友、出行、求医疗病、修仓库、酝酿、开仓库出货财、畋猎、取鱼')),
 '壬戌': dict(ji=J('月空、三合、临日、时阴、天仓、普护'), xiong=J('死气、地囊、天刑'),
   yi=J('祭祀、祈福、上册受封、上表章、会亲友、冠带、上官赴任、临政亲民、结婚姻、纳采问名、嫁娶、进人口、裁衣、竖柱上梁、经络、酝酿、立券交易、纳财、纳畜'),
   ji_shi=J('解除、求医疗病、筑堤防、修造动土、修仓库、修置产室、开渠穿井、安碓硙、补垣、修饰垣墙、平治道涂、破屋坏垣、栽种、破土')),
}
EXTRA = {
 '甲辰': '印本此格首段亦作「忌祭祀、祈福……牧养」，两段皆以「忌」起；按体例首段为宜，录入 yi',
 '丁未': '印本宜、忌两段皆有「剃头」',
 '丙子': '忌中「龙爵受封」为印本误字（当作袭爵受封）',
 '己卯': '忌中「上册求封」为印本误字（当作上册受封）',
 '丙申': '宜中「土册受封」为印本误字（当作上册受封）',
 '壬辰': '吉神「生期」为印本误字（当作生气）',
 '庚申': '凶神「八会」为印本误字（当作八专）',
 '乙卯': '日头「专取日」为印本误字（当作专收日）',
 '丙辰': '日头「宝闭日」为印本误字（推算为开日；本格吉凶神宜忌皆开日体例）',
 '壬戌': '忌中「补垣」印本如此（无塞穴二字）',
}

def patch(g, d):
    yi, js, ji, xi = d['yi'], d['ji_shi'], d['ji'], d['xiong']
    if g == '丁卯': ins(js, '进人口', '移徙'); ins(js, '针刺', '裁衣')
    if g == '甲戌': ins(yi, None, '祭祀')
    if g == '丙子':
        d['zhushi_buyi'] = False; yi += ['祭祀', '沐浴']
        js[js.index('袭爵受封')] = '龙爵受封'; ins(js, '上册受封', '上表章'); ins(js, '修造动土', '竖柱上梁')
        js[js.index('立券')] = '立券交易'; ins(js, '乘船渡水', '栽种')
    if g == '丁丑': ins(js, '求嗣', '上册受封'); ins(js, '纳采问名', '嫁娶')
    if g == '己卯': ins(js, '求嗣', '上册求封'); ins(js, '裁衣', '筑堤防')
    if g == '壬辰': ins(ji, '时阳', '生期')
    if g == '甲午':
        d['zhushi_buyi'] = False; yi.append('祭祀')
        js[js.index('交易')] = '立券交易'; ins(js, '开渠穿井', '安碓硙')
    if g == '丙申': ins(yi, '求嗣', '土册受封')
    if g == '丁酉': ins(js, '裁衣', '筑堤防')
    if g == '戊戌': ins(yi, None, '祭祀')
    if g == '癸卯': ins(js, '裁衣', '筑堤防')
    if g == '己酉': ins(yi, '沐浴', '剃头')
    if g == '庚申': xi.append('八会'); ins(yi, '出行', '进人口')
    if g == '癸亥': del js[js.index('启攒') + 1:]

days = {}
for i, g in enumerate(JZ):
    v = D[g]
    d = dict(page=28 + i // 3, header=HEAD.get(g, g + v['纳音'] + v['日体'] + v['建除'] + '日'),
             ji=list(v['吉神']), xiong=list(v['凶神']), yi=list(v['宜']), ji_shi=list(v['忌'] or []),
             zhushi_buyi=bool(v.get('诸事不宜')), extra='')
    if g in FULL: d.update(FULL[g]); d['zhushi_buyi'] = False
    else: patch(g, d)
    for k in ('ji', 'xiong', 'yi', 'ji_shi'):
        d[k] = ['玄武' if x == '元武' else '平治道涂' if x == '平治道途' else x for x in d[k]]
    d['extra'] = EXTRA.get(g, '')
    days[g] = d

head = ('芒种五月节，天道西北行，宜向西北行，宜修造西北维。天德在乾，月德在丙，月德合在辛，月空在壬，宜修造、取土。'
        '月建在午，月破在子，月厌在午，月刑在午，月害在丑，劫煞在亥，灾煞在子，月煞在丑，忌修造、取土。'
        '十五日长星，二十五日短星。芒种后十六日往亡，夏至前一日四离。夏至五月中，日躔在未宫为五月将，宜用艮巽坤乾时。')
out = {"month": 5, "juan": 24, "pages": [26, 47],
       "head": {"text": head,
                "jianyue": "甲己年建庚午、乙庚年建壬午、丙辛年建甲午、丁壬年建丙午、戊癸年建戊午",
                "zibai": {"孟年": [list("绿紫白"), list("黑赤碧"), list("白黄白")],
                          "仲年": [list("白白黄"), list("白绿紫"), list("碧黄赤")],
                          "季年": [list("赤碧黑"), list("黄白白"), list("紫白绿")]}},
       "days": days,
       "tail": "右六十干支，从建午者，始芒种，终夏至。其神煞吉凶，用事宜忌，具于表。"}
json.dump(out, open('m05.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('ok', len(days))
