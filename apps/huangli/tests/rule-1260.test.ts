/** 规则集 1.26.0（D-0022 第五轮裁决，R-YXJ-1P0-001～009）：各条正反、边界例。基线逐日变化见 tests/baseline.test.ts 第 24 项。 */
import { eventMonth, judgeAs, teaserOf } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { shanNianSha } from '../server/xiangzhu';
import { dayFacts } from '../server/yuxiaji';
import { URGENT_SANG, tuiYiBu, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { hourWindow, recLabel, windowText } from '../src/domain/hourSay';
import { hunLax, tierTrace, xingPoHai } from '../src/domain/plain';
import { byHour, preJieHour } from '../src/domain/pro';
import { rankMonth } from '../src/domain/rank';

const day = (ev: Parameters<typeof eventMonth>[1], d: string, c?: Parameters<typeof eventMonth>[2], zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, c, zhu).days.find((x) => x.date === d)!;
const hour = (d: string, ev: Parameters<typeof shichenOf>[1], zhi: string, zhu?: Parameters<typeof shichenOf>[2], c?: Parameters<typeof shichenOf>[3]) => shichenOf(d, ev, zhu, c).hours.find((h) => h.zhi === zhi)!;

describe('第 1 点：交节当天没有能用的时辰', () => {
  // 1.34.0（D-0031）：室内装修这天封顶平后又叠两条说忌的提醒降成凶，换同一天的穿井修井（仍封顶平）
  it('穿井修井 2027-01-05（22:10 交小寒）最多算「平」，写明原因；不当本月最好', () => {
    const m = eventMonth('2027-01', 'chuanjing').days;
    const d = m.find((x) => x.date === '2027-01-05')!;
    expect(d.zonghe!.tier).toBe('平');
    expect(tierTrace(d).text).toContain('没有能用的时辰'); // 1.27.0 起说「这件事一般办的时段里没有能用的时辰」
    expect(rankMonth(m).best.map((x) => x.date)).not.toContain('2027-01-05');
  });
  it('开业 2027-01-05：交节以后只有夜里能用，1.27.0（D-0023 第 2 点）按开业 7–19 点算没有能用的时辰，最多平、同级排最后', () => {
    const d = day('kaiye', '2027-01-05');
    expect(d.zonghe!.tier).toBe('平');
    expect(d.zonghe!.key[0]).toBeLessThan(0);
    expect(day('kaiye', '2027-01-11').zonghe!.key[0]).toBe(0);
  });
  it('出日课：定在交节以前的时辰，等级与理由按上个月这天（2027-03-06 子时在交惊蛰前；午时在后）', () => {
    const d = day('anzang', '2027-03-06');
    expect(d.jieOld).toBeTruthy();
    expect(preJieHour('2027-03-06', '子时（23–1点）')).toBe(true);
    expect(preJieHour('2027-03-06', '午时')).toBe(false);
    expect(preJieHour('2027-03-08', '子时')).toBe(false); // 不是交节日
    expect(byHour(d, '2027-03-06', '子时').zonghe).toBe(d.jieOld!.zonghe);
    expect(byHour(d, '2027-03-06', '午时')).toBe(d);
  });
});

describe('第 2 点：立春当天交节以前的时辰，冲太岁按旧年', () => {
  it('2027-02-04（9:46 交立春）搬家：子时冲午年（旧年）算冲太岁，丑时不再算冲未年', () => {
    expect(hour('2027-02-04', 'banjia', '子').bad.some((x) => x.startsWith('时冲太岁（子时冲午年，立春前仍属上一年）'))).toBe(true);
    expect(hour('2027-02-04', 'banjia', '丑').bad.some((x) => x.startsWith('时冲太岁'))).toBe(false);
  });
  it('交节以后的时辰照新年：申时不冲，未年冲的是丑时（第二天起）', () => {
    expect(hour('2027-02-05', 'banjia', '丑').bad.some((x) => x.startsWith('时冲太岁（丑时冲未年）'))).toBe(true);
  });
});

describe('第 3 点：往亡、归忌降一等', () => {
  it('出行 2026-12-18 归忌：上吉降成次吉', () => {
    const d = day('chuxing', '2026-12-18');
    expect(d.zonghe!.tier).toBe('次吉');
    expect(d.zonghe!.why.some((w) => w.startsWith('归忌日（《协纪》忌远回、归家），降一等'))).toBe(true);
  });
  it('搬家：往亡降一等（不再只排后）；1.27.0（D-0023 第 3 点）归忌也降一等、不再排后', () => {
    const w = day('banjia', '2027-01-10');
    expect(w.zonghe!.why.some((x) => x.startsWith('往亡日'))).toBe(true);
    expect(w.zonghe!.key[0]).toBe(0);
    const g = day('banjia', '2027-01-09');
    expect(g.zonghe!.why.some((x) => x.startsWith('归忌'))).toBe(true);
    expect(g.zonghe!.key[0]).toBe(0);
  });
});

describe('第 6、45 点：退一步', () => {
  // 1.34.0（D-0031）：原用 2027-03-06，不算那一条时也叠说忌的提醒落到凶，和算时一样；换同样妨新娘本身的八月 2027-09-11
  // 1.40.0（D-0035 F01 ③）：旧讲究对婚嫁不再叠加降等，2027-09-11 从平升到次吉（不算那一条时上吉）
  it('婚嫁：不算「对新人不利的月份」那一条时的等级也算（女兔男鸡 2027-09-11 次吉，不算时上吉）', () => {
    const d = day('jiaqu', '2027-09-11', { bride: '卯', groom: '酉' });
    expect(d.zonghe!.tier).toBe('次吉');
    expect(d.zonghe!.unYear).toEqual({ tier: '上吉', why: ['这个月（节气月八月）对新娘自己不利'] });
    expect(hunLax('这个月（节气月二月）对新娘自己不利')).toContain('《选择求真》不取');
    expect(hunLax('今年（未年）是属鼠的新郎不宜娶亲的年份（合婚说的婚凶年）')).toContain('《象吉通书》');
  });
  const fake = (date: string, why: string[], tier: AlmanacJudgedData['zonghe'] extends infer Z ? Z extends { tier: infer T } ? T : never : never): AlmanacJudgedData =>
    ({ date, level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '', zonghe: { tier: '凶', key: [0], yes: [], no: [], dengdi: null, why: [], unYear: { tier, why } } }) as AlmanacJudgedData;
  it('第 45 点：只降一等的年克山家、阴府不算进「只犯一条」', () => {
    const two = fake('2027-03-01', ['房子坐向（癸山）今年逢岁破（未年冲丑）', '房子坐向（癸山）今年逢年克山家（丁未年）'], '次吉');
    const hard2 = fake('2027-03-02', ['房子坐向（癸山）今年逢岁破（未年冲丑）', '房子坐向（癸山）今年逢坐三煞（丁未年三煞在申酉戌）'], '次吉');
    expect(tuiYiBu([two, hard2]).map((d) => d.date)).toEqual(['2027-03-01']);
  });
  it('第 12 点：葬事的退一步按离今天最近排', () => {
    const a = fake('2027-03-09', ['x'], '上吉');
    const b = fake('2027-03-02', ['x'], '平');
    expect(tuiYiBu([a, b], true).map((d) => d.date)).toEqual(['2027-03-02', '2027-03-09']);
  });
});

describe('第 8、9 点：最吉卡同级有别的日子时不挑节令喜事、俗忌日', () => {
  it('搬家 2027-04-05 清明：提醒民间少办喜事，同级排后', () => {
    const d = day('banjia', '2027-04-05');
    expect(d.cautions).toContain('民间习俗：清明是扫墓祭祖的日子，民间少办喜事（只提醒，等级不变）');
    expect(d.zonghe!.key[0]).toBeLessThan(0);
  });
  it('订婚 2027-02-08（正月初三赤狗日）同级排后；不是俗忌的日子不动', () => {
    expect(day('dinghun', '2027-02-08').zonghe!.key[0]).toBeLessThan(0);
    expect(day('dinghun', '2027-02-12').zonghe!.key[0]).toBe(0);
  });
});

describe('第 11 点：破土动工年克山家不做制化（《协纪》说修造年克不能制）', () => {
  it('坐癸 2027（丁未）仍逢年克山家', () => {
    expect(shanNianSha('癸', '2027-06-15', dayFacts('2027-06-15')).some((x) => x.startsWith('年克山家'))).toBe(true);
  });
});

describe('第 12 点：丧事按离今天最近', () => {
  it('安葬：最吉卡就是最近能用的一天；免费那一句同', () => {
    const m = eventMonth('2027-03', 'anzang').days; // 1.43.0 换例（原 2026-12，10 日以后没有能用的了）：4 日平在前，6 日次吉在后
    const r = rankMonth(m, true, undefined, { byDate: true });
    const first = m.filter((d) => ['上吉', '次吉', '平'].includes(d.zonghe!.tier) && !d.cautions.some((c) => c.startsWith('这天没有能用的时辰')))[0];
    expect(r.best.map((d) => d.date)).toEqual([first.date]);
    expect(teaserOf('2027-03', 'anzang', undefined, '2027-03-01').best?.date).toBe(first.date);
  });
  it('F-59：成服戴孝跟丧事走，同安葬按离今天最近排；除灵、修坟改葬不急', () => {
    expect([...URGENT_SANG].sort()).toEqual(['anling', 'anzang', 'chengfu', 'chubin', 'hulingcuo', 'pochou', 'rulian', 'rulingcuo']); // 1.28.0 加入殓、出殡（移柩）；1.29.0 加安灵（D-0025 第 17 点）；1.30.0 加烧灵屋、安灵屋（D-0026 第 5 条，同安灵）
    const m = eventMonth('2026-12', 'chengfu').days.filter((d) => d.date >= '2026-12-10');
    const first = m.filter((d) => ['上吉', '次吉', '平'].includes(d.zonghe!.tier) && !d.cautions.some((c) => c.startsWith('这天没有能用的时辰')))[0];
    expect(rankMonth(m, true, undefined, { byDate: true }).best.map((d) => d.date)).toEqual([first.date]);
    expect(teaserOf('2026-12', 'chengfu', undefined, '2026-12-10').best?.date).toBe(first.date);
  });
  it('出殡下葬、破土先挑上午（5–11 点），其余事不变', () => {
    expect(windowText(hourWindow('anzang'))).toBe('5–11 点');
    expect(windowText(hourWindow('pochou'))).toBe('5–11 点');
    expect(windowText(hourWindow('chuling'))).toBe('7–21 点');
  });
});

describe('第 15 点：岁破只按本山', () => {
  it('丁未年岁破在丑：坐丑山犯，坐癸山（双山同宫）不犯', () => {
    const f = dayFacts('2027-06-15');
    expect(shanNianSha('丑', '2027-06-15', f).some((x) => x.startsWith('岁破'))).toBe(true);
    expect(shanNianSha('癸', '2027-06-15', f).some((x) => x.startsWith('岁破'))).toBe(false);
  });
});

describe('第 16 点：旬空优先于贵人登天门', () => {
  it('搬家 2026-12-07 丑时：贵登天门又逢旬空，按诸书合看算凶', () => {
    const h = hour('2026-12-07', 'banjia', '丑');
    expect(h.verdict).toBe('凶');
    expect(h.notes.some((x) => x.includes('旬空优先'))).toBe(true);
  });
  it('反例：不看旬空的事（今日）同一时辰仍按贵登天门定大吉', () => {
    expect(hour('2026-12-07', undefined, '丑').verdict).toBe('大吉');
  });
});

describe('第 17、41 点：刑、破、害只提醒', () => {
  it('搬家 2027-01-14 坐癸：戌时与坐向相刑，标出，等级不变（仍大吉）', () => {
    const h = hour('2027-01-14', 'banjia', '戌', { shan: '癸' });
    expect(h.notes).toContain('刑破害注意：戌时与房子坐向（癸山）相刑（只提醒，不改等级）');
    expect(h.verdict).toBe('大吉');
  });
  it('候选卡：应试 12/16 甲子日对属羊相害；婚嫁新人的刑、害不重复标', () => {
    expect(xingPoHai('子', [['老钱', '未']])).toEqual(['和老钱（属羊）相害']);
    expect(xingPoHai('午', [['新娘', '卯']])).toEqual(['和新娘（属兔）相破']);
    expect(xingPoHai('子', [['新娘', '卯']], ['刑', '害'])).toEqual([]);
    expect(xingPoHai('辰', [['自己', '辰']])).toEqual([]); // 自刑不算
  });
});

describe('第 19、20 点：时段', () => {
  it('出行 5–21 点；理发 1.27.0 起 7–21 点（D-0023 第 24 点）', () => {
    expect(windowText(hourWindow('chuxing'))).toBe('5–21 点');
    expect(windowText(hourWindow('titou'))).toBe('9–21 点'); // D-0042（r02-5、L03-6）：只推店里开门的钟点；能不能用仍按 7–21 点看（usableWindow），等级不变
  });
  it('推荐里的午时注明取前半段', () => {
    expect(recLabel({ zhi: '午', range: '11–13点' }, 'jiaqu')).toBe('午时（11–13点，中午，宜取 11 点到 12 点前半段）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    // 只给婚嫁（第六轮回归 rC 新发现：装修、安床等不加）
    expect(recLabel({ zhi: '午', range: '11–13点' }, 'zhuangxiu')).toBe('午时（11–13点，中午）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(recLabel({ zhi: '未', range: '13–15点' })).toBe('未时（13–15点，下午）'); // 第九轮 RF5：时段词
  });
});

describe('第 21 点：个人小事时辰只按为谁办的那一人', () => {
  it('应试：不避妻子的冲；搬家照旧避', () => {
    const z = { gz: '庚子', nv: '丁卯' };
    expect(hour('2026-12-26', 'kaoshi', '酉', z).bad.some((x) => x.startsWith('你家：'))).toBe(false);
    expect(hour('2026-12-26', 'banjia', '酉', z).bad).toContain('你家：时支酉冲本命卯');
  });
});

describe('第 42 点：安葬寅日提醒', () => {
  it('2026-12-18 丙寅：《协纪》《鳌头》这天也忌祭祀；等级只看本事', () => {
    expect(judgeAs('anzang', '2026-12-18').cautions).toContain('寅日：彭祖百忌说「寅不祭祀」，《协纪》《鳌头》这天也忌祭祀，下葬、除灵当天一般都要祭拜，心里有个数（只提醒，等级不变）');
  });
});

describe('第 49 点：时家孤辰寡宿缺格补录（按「甲子日孤戌寡辰、逐日顺移」推法）', () => {
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const J = Array.from({ length: 60 }, (_, i) => '甲乙丙丁戊己庚辛壬癸'[i % 10] + ZHI[i % 12]);
  it('六十日每天的孤辰、寡宿时辰，两部书（《臞仙》即《选择》直时图、《鳌头》）都有', () => {
    let d = new Date(Date.UTC(2027, 0, 1));
    const seen = new Set<string>();
    for (let k = 0; k < 60; k++, d = new Date(d.getTime() + 864e5)) {
      const s = d.toISOString().slice(0, 10);
      const gz = dayFacts(s).ganzhi;
      seen.add(gz);
      const i = J.indexOf(gz);
      const hs = shichenOf(s, 'jiaqu', undefined, { bride: '子', groom: '寅' }).hours;
      for (const [k2, z] of [['孤辰', ZHI[(10 + i) % 12]], ['寡宿', ZHI[(4 + i) % 12]]] as const)
        expect(hs.find((h) => h.zhi === z)!.bad.find((x) => x.startsWith(k2)), `${gz} ${z} ${k2}`).toContain('《臞仙》《鳌头》');
    }
    expect(seen.size).toBe(60);
  });
});
