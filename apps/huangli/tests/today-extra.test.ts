/**
 * 「今日」古籍资料（ZHENGLI 11.5 T1，只作资料、不判吉凶）。每项至少一条核对；数据副本与 docs/sources/data 逐字节一致。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { duizhaoOf } from '../server/duizhao';
import { eventHours, jiesuOf, nianZibai, qiYuan, taishenOf, taishenPlace, todayZiliao, yueZibai } from '../server/today-extra';
import { dayFacts } from '../server/yuxiaji';
import { answerFree, answerMember } from '../server/almanac';
import QIN from '../server/data/B043-qinxing.json';
import QX from '../server/data/B079-fangshen.json';
import { FAN_CHARS } from '../server/today-explain';

const docs = (f: string) => readFileSync(resolve('../../docs/sources/data', f), 'utf8');
const sec = (date: string, id: string) => todayZiliao(date).sections.find((s) => s.id === id)!;
const row = (date: string, id: string, k: string) => sec(date, id).rows.find((r) => r[0].startsWith(k))![1];
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JIAZI = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);

describe('服务器数据副本与 docs/sources/data 一致', () => {
  for (const f of ['B007-p269-305.json', 'B043-qinxing.json', 'B051-yunqi-60.json', 'B064-dimujing.json', 'B079-fangshen.json', 'B079-zhuyue.json', 'B085-zhishi-720.jsonl', 'B050-taishen.json'])
    it(f, () => expect(readFileSync(resolve('server/data', f), 'utf8')).toBe(docs(f)));
});

describe('1 年家、月家紫白', () => {
  it('年家与《永宁通书》年白九宫表逐年一致（三元各六十年）', () => {
    const rows = docs('B012-nianbai-jiugong.tsv').trim().split('\n').slice(1).map((l) => l.split('\t'));
    let n = 0;
    for (const r of rows)
      for (const [yuan, col] of [[0, 1], [1, 2], [2, 3]])
        for (const gz of r[col].split('、')) {
          expect(nianZibai(1864 + yuan * 60 + JIAZI.indexOf(gz)).star).toBe(r[0]);
          n++;
        }
    expect(n).toBe(180);
  });
  it('月家与同书月白表一致', () => {
    const rows = docs('B012-yuebai.tsv').trim().split('\n').slice(1).map((l) => l.split('\t'));
    const MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    for (const r of rows)
      for (const [col, zhis] of [[1, '寅申巳亥'], [2, '子午卯酉'], [3, '辰戌丑未']] as const)
        for (const m of r[col].replace(/\(=(.+)\)/, '、$1').split('、'))
          for (const z of zhis) expect(yueZibai(z, MONTH.indexOf(m) + 1)).toBe(r[4]);
  });
  it('立春换年：2027-02-03 仍是丙午一白，2027-02-04 丁未九紫、寅月五黄', () => {
    expect(row('2027-02-03', 'zibai', '年家')).toContain('一白');
    expect(row('2027-02-04', 'zibai', '年家')).toBe('九紫入中（下元丁未年）：右弼星，属火，与三白同为吉星；主喜庆发福');
    // 第一层一句白话，星名在「看依据」（第二轮试用 F）
    expect(sec('2026-12-06', 'zibai').now).toBe('这一年、这个月、这天轮到吉星。');
    expect(sec('2026-12-07', 'zibai').now).toBe('这一年、这天轮到吉星，这个月轮到凶星；修房、动方位时多留意。');
    expect(row('2027-02-04', 'zibai', '月家')).toContain('五黄入中（寅月）：廉贞星');
  });
});

describe('2 七元禽星', () => {
  it('2026-10-17 甲子为六元值氐；此后七个甲子依次轮元，每元甲子的值日宿与《禽星易见》七元相合', () => {
    expect(qiYuan('2026-10-17')).toBe(6);
    expect(qiYuan('2026-10-16')).toBe(5);
    for (let k = -7; k < 7; k++) {
      const d = addDays('2026-10-17', 60 * k);
      expect(dayFacts(d).ganzhi).toBe('甲子');
      expect(dayFacts(d).xiu).toBe(QIN.qiyuan[qiYuan(d) - 1].jiazi_xiu);
    }
  });
  it('今日显示值元与禽名', () => {
    expect(row('2026-12-06', 'qinxing', '值元')).toContain('第六元');
    expect(row('2026-12-06', 'qinxing', '本日禽星')).toBe('星日马，属日禽');
    expect(sec('2026-12-06', 'qinxing').now).toBe('星日马值日，《鳌头通书》按七曜说：宜修造，不宜安葬。选日子里写的吉凶出自二十八宿歌，是另一套说法。' /* 盲审三 t24m：两页一说好一说坏，写明各出哪套 */);
  });
});

describe('3 黄道吉时、贵人登天门、逐时神煞', () => {
  it('黄黑道（协纪推法）与《臞仙肘后神枢》日家黄黑道时表逐格一致', () => {
    const t = QX['日家黄黑道时_按日支'] as Record<string, string[]>;
    for (let i = 0; i < 12; i++) {
      const date = addDays('2026-12-06', i);
      const z = ZHI.indexOf(dayFacts(date).zhi);
      for (const h of todayZiliao(date).hours) {
        const name = Object.keys(t).find((k) => t[k][z] === h.zhi)!.replace('玄', '元');
        expect(h.dao.startsWith(name)).toBe(true);
      }
    }
  });
  it('每个时辰诸书合看（1.18.0；2026-12-06 甲寅日，小雪后亥月、丙午年：建寅破申合亥害刑巳，阳贵未阴贵丑，禄寅，喜神寅，五不遇午，旬空子丑，截路申酉）', () => {
    const hours = todayZiliao('2026-12-06').hours;
    const v = Object.fromEntries(hours.map((h) => [h.zhi, h.verdict]));
    expect(v).toEqual({
      子: '大吉', // 贵登天门（甲日小雪夜，按协纪图校正为子）；冲太岁只提醒大事
      丑: '大吉', // 协纪、臞仙、鳌头说宜
      寅: '次吉', // 鳌头、宗镜说宜，臞仙说忌
      卯: '大凶', // 朱雀黑道：协纪、臞仙、鳌头说忌
      辰: '大吉', // 金匮黄道
      巳: '凶', // 时冲月建（亥），最多算凶
      午: '次吉', // 贵登天门，但犯五不遇（两说）
      未: '大吉', // 四家都说宜
      申: '大凶', // 时破：四家都说忌
      酉: '凶',
      戌: '凶', // 司命入夜不算黄道，四家按黑道（D-0021 第 18 点）
      亥: '凶',
    });
    expect(hours.every((h) => h.yi.length > 0)).toBe(true);
    expect(hours[0]).toMatchObject({ dao: '青龙黄道', huang: true, range: '23–1 点', yiBy: ['《协纪》', '《臞仙》', '《鳌头》'], jiBy: [] }); // 旬空只对嫁娶、上任、修造等所忌的事算，今日只提醒
    expect(hours[0].notes[0]).toMatch(/^大事注意：时冲太岁/);
    expect(hours[0].notes[1]).toMatch(/^嫁娶、上任、修造注意：旬中空亡/);
    expect(hours[8].notes[0]).toMatch(/^出门注意：截路空亡（协纪、臞仙）/);
    expect(hours[8].bad[0]).toMatch(/^时破/);
    expect(hours[6].notes.some((x) => x.startsWith('两说'))).toBe(true);
    // 乌兔经、时禽、时家紫白只作参考
    expect(hours[7].ref).toContain('太阳时（《乌兔经》说；诸家注以为不是真太阳，只作参考）');
    expect(hours[7].ref.some((x) => x.startsWith('时禽：'))).toBe(true);
    expect(hours[7].ref.some((x) => x.startsWith('时家紫白：'))).toBe(true);
    expect(hours[10].bad.some((x) => x.includes('司命只管白天'))).toBe(true);
    // 《选择》表里的孤辰（子时）只作参考
    expect(hours[0].ref.some((x) => x.startsWith('孤辰（《选择》'))).toBe(true);
    expect(sec('2026-12-06', 'huangdao').now).toBe('好时辰：子、丑、辰、未时；也可用：寅、午时；宜避开：卯、巳、申、酉、戌、亥时。');
    expect(sec('2026-12-06', 'huangdao').note).toBe('走陆路出门留意申、酉时；嫁娶、上任、修造留意子、丑时；子时冲太岁，大事不用。');
  });
  it('建破合害刑与协纪表一致（六十日逐时）', () => {
    for (let i = 0; i < 60; i++) {
      const d = addDays('2026-12-06', i);
      const zhi = dayFacts(d).zhi;
      const hours = todayZiliao(d).hours;
      const at = (k: string) => hours.filter((h) => h.good.concat(h.bad).some((x) => x.startsWith(k))).map((h) => h.zhi);
      expect(at('时破')).toEqual([ZHI[(ZHI.indexOf(zhi) + 6) % 12]]);
      expect(at('时建')).toEqual([zhi]);
    }
  });
  it('贵登天门：雨水亥将甲日昼卯夜酉（协纪表与推法同）；两格表与推法不合者照录并注明', () => {
    const d = '2027-02-24'; // 甲戌日，雨水后
    expect(dayFacts(d).gan).toBe('甲');
    expect(row(d, 'tianmen', '协纪表')).toBe('白天：卯　夜里：酉');
    expect(row(d, 'tianmen', '按推法')).toBe('白天（阳贵）：卯时　夜里（阴贵）：酉时');
    expect(sec(d, 'tianmen').now).toMatch(/卯|酉/);
    // 贵登天门的时辰又犯五不遇、冲月建（2026-12-07 乙日巳时，交节前属亥月），不再说「最好」；冲月建优先算凶（D-0021 第 3 点）
    // 第八轮 F20：交节前按上个月算的照写，只说不推荐
    expect(sec('2026-12-07', 'tianmen').now).toBe('丑时贵人登天门，算大吉，交节前按上个月算，不推荐；巳时贵人虽登天门，但又犯别的忌，只算凶，交节后也不推荐。');
    expect(sec('2027-01-05', 'tianmen').now).toBe('巳时贵人登天门，算大吉，交节前按上个月算，不推荐；亥时同样算大吉，仅 22:10 至 23:00 可用。');
    // 五不遇的巳时同是贵登天门，但又冲月建（D-0021 第 3 点算凶）：说「避开」，与时辰盘一致
    expect(sec('2026-12-07', 'wubuyu').now).toBe('避开巳时。');
    // 说「避开」的五不遇时辰，时辰盘上一定是凶或大凶
    for (let i = 0; i < 60; i++) {
      const d = addDays('2026-12-06', i);
      const avoid = /^避开(\S+?)时/.exec(sec(d, 'wubuyu').now)?.[1].split('、') ?? [];
      for (const z of avoid) expect(['凶', '大凶']).toContain(todayZiliao(d).hours.find((h) => h.zhi === z)!.verdict);
    }
    // 任何一个时辰，「逐时」里不再写「一天里最好的时辰」
    for (let i = 0; i < 60; i++) for (const h of todayZiliao(addDays('2026-12-06', i)).hours) expect(h.good.join()).not.toContain('一天里最好');
    expect(sec('2026-12-06', 'tianmen').note ?? '').not.toMatch(/存疑|p\d/);
    expect(row('2026-12-06', 'tianmen', '协纪表')).toBe('白天：午　夜里：子');
  });
});

describe('4 五不遇、截路空亡（两说并列）', () => {
  it('甲日五不遇午时（时干克日干），庚日子、戌', () => {
    expect(row('2026-12-06', 'wubuyu', '协纪')).toBe('午时');
    const geng = '2026-11-22';
    expect(dayFacts(geng).gan).toBe('庚');
    expect(row(geng, 'wubuyu', '协纪')).toBe('子、戌时');
    expect(row(geng, 'wubuyu', '另一说')).toBe('辰、戌、丑、未时');
  });
  it('戊日截路空亡：协纪子丑戌亥，臞仙子丑', () => {
    const wu = Array.from({ length: 10 }, (_, i) => addDays('2026-12-06', i)).find((d) => dayFacts(d).gan === '戊')!;
    expect(row(wu, 'jielu', '协纪')).toBe('子、丑、戌、亥时');
    expect(row(wu, 'jielu', '臞仙')).toBe('子、丑时');
    expect(todayZiliao(wu).hours[10].notes.some((x) => x.startsWith('出门注意：截路空亡（协纪；臞仙不列）'))).toBe(true);
    expect(sec(wu, 'jielu').now).toBe('走陆路出门避开子、丑、戌、亥时。');
  });
});

describe('5–9', () => {
  it('5 地母经按年干支（立春换年）', () => {
    expect(row('2026-12-06', 'dimu', '诗').startsWith('太岁丙午年，春夏多洪水')).toBe(true);
    expect(row('2027-02-04', 'dimu', '诗').startsWith('太岁丁未年')).toBe(true);
    expect(sec('2026-12-06', 'dimu').now).toContain('春夏多洪水');
  });
  it('繁体资料显示为简体：60 年地母经与运气表转换后不留表中繁体字', () => {
    for (let i = 0; i < 60; i++) {
      const d = addDays('2026-06-01', i * 366);
      const text = JSON.stringify([sec(d, 'dimu'), sec(d, 'yunqi')]);
      for (const c of FAN_CHARS) if (!'徵'.includes(c)) expect(text).not.toContain(c);
    }
  });
  it('6 五运六气：丙午水运太过、少阴司天；注明不作医疗建议', () => {
    expect(row('2026-12-06', 'yunqi', '大运')).toContain('水运太过');
    expect(row('2026-12-06', 'yunqi', '司天')).toBe('少阴君火（热）');
    expect(sec('2026-12-06', 'yunqi').note).toContain('古籍养生记载，不作医疗建议');
    // 2026-12-06 在小雪之后：终之气，客气阳明燥金、主气太阳寒水
    expect(sec('2026-12-06', 'yunqi').now).toBe('按古书推算：上半年偏热，下半年偏燥；全年还夹着偏多的寒气，所以不是一直热，冷热干湿会交替。实际冷不冷看当地天气预报。'); // 第四轮 H-27
    expect(sec('2026-12-06', 'yunqi').now).not.toMatch(/流衍|君火|燥金|太过/);
    expect(row('2026-12-06', 'yunqi', '终之气（小雪到大寒）←现在')).toContain('客气阳明燥金（燥），主气太阳寒水（寒）');
    // 大寒后、立春前已入下一运气年（注家通说）
    expect(sec('2027-01-25', 'yunqi').title).toBe('五运六气（丁未年）');
    expect(sec('2027-01-15', 'yunqi').title).toBe('五运六气（丙午年）');
  });
  it('7 岁阳岁阴：2026 柔兆敦牂，2027 强圉协洽', () => {
    expect(sec('2026-12-06', 'suiming').now).toBe('「丙午」年，古称「柔兆敦牂」。');
    expect(sec('2027-06-01', 'suiming').now).toBe('「丁未」年，古称「强圉协洽」。');
  });
  it('8 喜神、财神、贵神：甲日喜神东北寅时，财神只给通行历书一个（董公东南列作另一说），协纪阳贵未、曹说相反', () => {
    expect(row('2026-12-06', 'fangwei', '喜神')).toContain('东北（艮方），最好用寅时');
    expect(row('2026-12-06', 'fangwei', '财神')).toMatch(/^东北（现在的黄历/);
    expect(row('2026-12-06', 'fangwei', '财神·另一说')).toBe('东南（《董公选择日要览》）');
    expect(row('2026-12-06', 'fangwei', '贵神·协纪')).toBe('白天（阳贵）在未，西南；夜里（阴贵）在丑，东北');
    expect(row('2026-12-06', 'fangwei', '贵神·曹震圭说')).toContain('白天在丑');
    expect(sec('2026-12-06', 'fangwei').now).toBe('喜神东北，财神东北，贵神白天西南、夜里东北。');
  });
  it('9 臞仙逐月吉凶日：十月甲寅河魁；不显示存疑说明', () => {
    expect(row('2026-12-06', 'zhuyue', '十月甲寅日')).toBe('河魁（凶）');
    expect(sec('2026-12-06', 'zhuyue').now).toBe('「河魁」日，凶，宜回避。');
    const d = Array.from({ length: 60 }, (_, i) => addDays('2027-01-10', i)).find((x) => dayFacts(x).ganzhi === '癸巳' && dayFacts(x).monthNo === 12);
    if (d) expect(sec(d, 'zhuyue').note ?? '').not.toContain('存疑'); // 2026-12-18：和白话那句重复的说明已删
  });
});

describe('10 胎神占方（D-0019 第 13 条，只作提醒）', () => {
  const jiazi = (gz: string) => addDays('2026-10-17', JIAZI.indexOf(gz)); // 2026-10-17 甲子
  it('逐日与《剋择讲义注解》六十甲子日胎神表原文一致', () => {
    // 原表逐格：书页 103–104
    const T: Record<string, string> = { 甲子: '占门碓，外东南', 丙寅: '厨灶炉，外正南', 己卯: '占大门，外正西', 癸巳: '占房床，房内北', 戊戌: '房床栖，房内南', 甲辰: '门鸡栖，房内东', 己酉: '占大门，外东北', 癸亥: '占房床，外东南' };
    for (const [gz, want] of Object.entries(T)) {
      const d = jiazi(gz);
      expect(dayFacts(d).ganzhi).toBe(gz);
      expect(sec(d, 'taishen').rows[0][1]).toBe(want);
    }
  });
  it('第一层一句白话：日胎神、月胎神都在，没有孕妇不用管（第三轮 H-06）', () => {
    expect(taishenPlace('厨灶栖')).toBe('厨房、灶台、鸡窝');
    expect(taishenPlace('占门碓')).toBe('门口、石碓（舂米的石臼）');
    expect(taishenPlace('门鸡栖')).toBe('门口、鸡窝');
    const now = sec(jiazi('甲子'), 'taishen').now;
    expect(now).toMatch(/^这天在门口、石碓（舂米的石臼）一带、屋外东南方；农历这个月在\S+。家里没有孕妇不用管。$/);
    expect(sec(jiazi('癸巳'), 'taishen').now).toContain('屋里北边');
  });
  it('原书与日干、日支两表不合的五天按两表读，只写读后的结论（创始人 2026-12-13：原印只留在典籍）', () => {
    expect(taishenOf('乙酉')).toBe('碓磨门，外西北');
    expect(sec(jiazi('乙酉'), 'taishen').note).not.toMatch(/原书|印作|读作/);
    expect(sec(jiazi('乙酉'), 'taishen').now).toContain('石碓石磨、门口');
    expect(taishenOf('辛丑')).toBe('厨灶厕，房内南');
    expect(sec(jiazi('甲子'), 'taishen').note).not.toContain('原书');
  });
  it('六十日的所占之处都以日干之物起头（甲己门、乙庚碓磨、丙辛厨灶、丁壬仓库、戊癸房床）', () => {
    const HEAD: Record<string, string> = { 甲: '门', 己: '门', 乙: '碓磨', 庚: '碓磨', 丙: '厨灶', 辛: '厨灶', 丁: '仓库', 壬: '仓库', 戊: '房床', 癸: '房床' };
    for (const gz of JIAZI) expect(taishenOf(gz).replace(/^占/, '').startsWith(HEAD[gz[0]]) || taishenOf(gz).startsWith(`占大${HEAD[gz[0]]}`)).toBe(true);
  });
  it('逐月按农历月：2026-10-17 农历九月在门房；闰月按本月', () => {
    expect(row('2026-10-17', 'taishen', '农历九月')).toBe('门房');
    expect(row('2025-08-01', 'taishen', '农历六月')).toBe('床仓'); // 2025 闰六月
  });
});

describe('接口与出处', () => {
  it('GET /api/almanac/ziliao 免费可缓存；坏日期 400', () => {
    const a = answerFree('/api/almanac/ziliao', new URLSearchParams('d=2026-12-06'));
    expect(a.status).toBe(200);
    expect(a.cache).toBe(true);
    expect(answerFree('/api/almanac/ziliao', new URLSearchParams('d=2026-13-01')).status).toBe(400);
  });
  it('一年内每天都排得出，九项俱全，每项都有出处', () => {
    for (let i = 0; i < 366; i++) {
      const z = todayZiliao(addDays('2027-01-01', i));
      expect(z.sections.map((s) => s.id).filter((x) => x !== 'jiesu').sort()).toEqual(['baoyi', 'dimu', 'fangwei', 'huangdao', 'jielu', 'nayin', 'qinxing', 'shensha', 'suiming', 'taishen', 'tianmen', 'wubuyu', 'yunqi', 'zhuyue', 'zibai']);
      expect(z.sections.every((s) => (s.id === 'jiesu' || /《.+》/.test(s.src)) && s.now.length > 3)).toBe(true);
      expect(z.hours.every((h) => ['大吉', '吉', '次吉', '平', '凶', '大凶'].includes(h.verdict))).toBe(true);
      expect(z.hours).toHaveLength(12);
    }
  });
});

describe('选了要办的事：按这件事重算时辰（诸书合看＋《选择》择时断例）', () => {
  const D = '2026-12-06'; // 甲寅日：截路申酉，旬空子丑
  const v = (e: Parameters<typeof eventHours>[1]) => Object.fromEntries(eventHours(D, e).hours.map((h) => [h.zhi, h.verdict]));
  it('出行：截路空亡、旬中空亡都算凶；青龙、天德、明堂时利出行', () => {
    const h = eventHours(D, 'chuxing').hours;
    expect(h[0].bad.some((x) => x.startsWith('旬中空亡（本事所忌，《选择》择时断例'))).toBe(true); // 走查 2026-12-20：《宗镜》并进同一条
    expect(h[0].verdict).toBe('次吉'); // 1.26.0（D-0022 第 16 点）：出行逢旬空，旬空优先，贵登天门不再定大吉，按诸书合看
    expect(h[0].notes.some((x) => x.includes('旬空优先'))).toBe(true);
    expect(h[0].jiBy).toContain('《选择》');
    expect(h[9].bad).toContain('截路空亡（本事所忌，《选择》择时断例）');
    expect(h[5].good).toContain('天德时出行吉（《选择》择时断例）');
  });
  it('安葬：截路空亡不忌，旬空与本事无关；玉堂时宜安葬', () => {
    const h = eventHours(D, 'anzang').hours;
    expect(h[8].notes[0]).toMatch(/^截路空亡：本事不忌/);
    expect(h[0].ref).toContain('旬中空亡（与本事无关）');
    expect(h[7].good).toContain('玉堂时宜安葬、文书喜庆、见大人（《选择》择时断例）');
    expect(v('anzang')['子']).toBe('凶'); // 1.38.0 追加 b：贵登天门抵不过大事冲太岁，最多算凶
  });
  it('安灶：玉堂时不利泥灶', () => {
    expect(eventHours(D, 'anzao').hours[7].bad).toContain('玉堂时不利泥灶（《选择》择时断例；《鳌头》也说玉堂不宜作灶）');
    expect(v('anzao')['未']).toBe('次吉');
  });
  it('没有专条的事与今日页综合相同', () => {
    const base = todayZiliao(D).hours.map((h) => h.verdict);
    expect(eventHours(D, 'caiyi').hours.map((h) => h.verdict)).toEqual(base);
    expect(eventHours(D, 'caiyi').note).toBe('时辰好坏照《协纪》《臞仙》《鳌头》《宗镜》四部书。一个时辰好坏不代表一整天。');
  });
  it('会员依据答复带本事时辰，不改当日判定', () => {
    const a = answerMember({ kind: 'basis', date: D, event: 'chuxing' });
    expect(a.status).toBe(200);
    const body = a.body as { hours: unknown[]; judged: unknown };
    expect(body.hours).toHaveLength(12);
    const b = answerMember({ kind: 'basis', date: D });
    expect((b.body as { hours?: unknown }).hours).toBeUndefined();
  });
});

describe('第三轮 H-05：纳音、吉神凶神、节俗（只作资料，不判吉凶）', () => {
  it('纳音：年、月、日三柱；2026-12-06 甲寅日大溪水', () => {
    const n = sec('2026-12-06', 'nayin');
    expect(n.now).toBe('「甲寅」日，纳音「大溪水」，五行属水。');
    expect(n.rows.map(([k]) => k)).toEqual(['丙午年', '己亥月', '甲寅日']); // 大雪（12-07）前仍是亥月
    expect(n.rows[0][1]).toBe('天河水');
  });
  it('吉神凶神照录《协纪》月表，与诸书对照同一格', () => {
    const s = sec('2026-12-08', 'shensha'); // 子月丙辰日
    const xj = duizhaoOf('2026-12-08').books.find((b) => b.id === 'xieji')!;
    expect(xj.jishen.length).toBeGreaterThan(0);
    expect(s.rows).toEqual([['吉神宜趋', xj.jishen.join('、')], ['凶神宜忌', xj.xiongshen.join('、')]]);
    expect(s.now).toMatch(xj.xiongshen.length ? new RegExp(`凶神 ${xj.xiongshen.length} 位`) : /没有凶神/);
  });
  it('节俗只在节日、节气当天有：冬至做冬、惊蛰打小人、中元盂兰；平常日子没有', () => {
    expect(jiesuOf('2026-12-22')[0]).toEqual(['冬至', expect.stringContaining('做冬')]);
    expect(jiesuOf('2027-03-06')[0][1]).toContain('打小人');
    expect(jiesuOf('2027-08-16')[0][1]).toContain('盂兰');
    expect(jiesuOf('2027-03-09')[0][0]).toBe('龙抬头'); // 二月初二
    expect(sec('2026-12-22', 'jiesu').now).toMatch(/^冬至：/);
    expect(todayZiliao('2026-12-07').sections.some((s) => s.id === 'jiesu')).toBe(false);
  });
});
