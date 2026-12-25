// 第三十三批第 9 组：说明文字逐条对书（改错的地方各留一条，免得改回去）
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { dayFacts, baishiJi } from '../server/yuxiaji';
import { GLOSS, HE_SHANG, JIANCHU_SAY, plainLine, plainXz, SIXTY, XIONG_GLOSS } from '../src/domain/plain';
import { shichenOf } from '../server/shichen';
import { JIESU, jiesuOf, todayZiliao } from '../server/today-extra';
import { say } from '../src/domain/say';
import { seasons } from '../src/domain/season';
import { hourBanSay } from '../src/domain/share';
import { shenPlain } from '../src/domain/shenPlain';
import { whyAsk } from '../src/domain/whyAsk';

const doc = (p: string) => readFileSync('../../docs/' + p, 'utf8'), src = (p: string) => readFileSync('src/' + p, 'utf8');

describe('9.01 神煞半句话对《协纪辨方书》卷十一用事表', () => {
  const events: { name: string; yi: string[]; ji: string[] }[] = JSON.parse(doc('sources/data/B007-p385-399.json')).events;
  // 白话 → 书里的用事
  const W: Record<string, string[]> = { 定亲: ['结婚姻', '纳采问名'], 搬家: ['般移'], 修房: ['修宫室'], 盖房: ['营建宫室'], 拜神: ['祭祀'], 祈福: ['祈福'], 求子: ['求嗣'], 赴任: ['上官赴任', '临政亲民'], 宴请: ['宴会'], 签约: ['立券交易'], 嫁娶: ['嫁娶'], 婚嫁: ['嫁娶'], 进人口: ['进人口'], 收账: ['纳财'], 栽种: ['栽种'], 开张: ['开市'], 出行: ['行幸遣使'], 看病: ['求医疗病'], 入学: ['入学'], 打扫: ['扫舍宇'], 理发: ['整容剃头'], 盖屋顶: ['苫盖'], 坐船渡水: ['乘船渡水'], 扎针: ['针刺'], 开仓: ['开仓库出货财'], 出钱: ['开仓库出货财'], 动土: ['兴造动土'], 修墙: ['修饰垣墙'], 补墙: ['补垣塞穴'], 安葬: ['安葬'], 破土: ['破土'], 打铁: ['鼓铸'], 帮人: ['施恩惠恤孤惸'], 递交文书: ['上表章'], 忌远行回家: ['远回'] };
  // 书里另有写法、同一天的
  const AKA: Record<string, string[]> = { 普护: ['普护', '善护'], 小时: ['月建'], 致死: ['天吏'], 大败: ['大时'], 八龙: ['四忌', '四穷'], 七鸟: ['四忌', '四穷'], 九虎: ['四忌', '四穷'], 六蛇: ['四忌', '四穷'], 生气: ['生气', '开日'], 时阳: ['开日'] };
  const names = [...src('domain/shenPlain.ts').matchAll(/\['([^']+)', '([^']+)'\]/g)].flatMap((m) => m[1].split(' '));
  it('说宜什么、忌什么，那件事底下都列着这位神', () => {
    let n = 0;
    const bad: string[] = [];
    for (const name of names) {
      const say = shenPlain(name)!, side = say.includes('忌') ? 'ji' : 'yi';
      for (const [w, evs] of Object.entries(W)) {
        if (!say.includes(w)) continue;
        n++;
        if (!events.some((e) => evs.some((x) => e.name.startsWith(x)) && (AKA[name] ?? [name]).some((a) => e[side].some((y) => y.includes(a))))) bad.push(`${name}：${say}（${w}）`);
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(150);
  });
});

describe('9.01 词条', () => {
  it('四离是二分二至的前一天，四绝是四立的前一天，不混着说', () => {
    expect(plainLine('四离日（明日冬至）')).toContain('明天是冬至，春分、夏至、秋分、冬至的前一天叫「四离」，古书说不宜出远门、上任、嫁娶、搬家');
    expect(plainLine('四绝日（明日立春）')).toMatch(/明天是立春，立春、立夏、立秋、立冬的前一天叫「四绝」/);
    expect(GLOSS.四离).toContain('冬至的前一天');
    expect(GLOSS.四绝).toContain('立春');
  });
  it('元武就是玄武（《协纪》避清讳写「元」）；子时算哪一天：四部书都把十一点到零点算当天', () => {
    expect(shenPlain('元武')).toContain('就是玄武');
    for (const [f, t] of [['zeri/B013/part1-天文历法与斗首禽星.md', '半夜子时：上四刻属本日，下四刻属次日'], ['zeri/B079-下卷-候气神符鳌极.md', '子初一至四刻（上四刻）属本日，子正一至四刻（下四刻）属次日']]) expect(doc('knowledge/' + f).replace(/\*/g, '').includes(t), f).toBe(true);
    expect(doc('sources/data/B011-kx-j01-shike.txt').includes('子时上四刻属本日，下四刻属次日')).toBe(true);
    expect(doc('dianji/B014.md').includes('在上四刻交节仍属前一日')).toBe(true);
    const row = shichenOf('2027-03-12').sections.flatMap((x) => x.rows).find(([k]) => k === '子时算哪一天')!;
    expect(row[1]).toContain('叫「夜子时」，仍算当天');
    expect(row[1]).not.toContain('早子时');
  });
  it('杨公忌一年十三天：农历一年正好十三天，闰月那一年多一天；页面都这么说', () => {
    const n = (from: string, to: string) => {
      let c = 0;
      for (let t = Date.parse(from); t < Date.parse(to); t += 864e5) if (baishiJi(dayFacts(new Date(t).toISOString().slice(0, 10))).some((x) => x.name === '杨公忌日')) c++;
      return c;
    };
    expect(n('2026-02-17', '2027-02-06')).toBe(13); // 丙午年
    expect(n('2025-01-29', '2026-02-17')).toBe(14); // 乙巳年闰六月
    for (const f of ['domain/plain.ts', 'domain/whyAsk.ts', 'domain/whyDay.ts', 'ui/AlmanacLeaf.tsx']) expect(src(f)).not.toMatch(/十三个左右/);
  });
  it('危日取「安」的意思（卷十「危日取安为义，故宜安床」），不说「站得高」；满日也宜出货', () => {
    expect(JIANCHU_SAY.危).toMatch(/居安思危.*宜安床/);
    expect(whyAsk('正月初五', '', '', '危')!.a).toMatch(/取「安」的意思/);
    expect(whyAsk('正月初五', '', '', '满')!.a).toMatch(/收钱、出货/);
  });
  it('彭祖酉日「不会客，宾主有伤」：不说客人醉后闹事（那是《鳌头》的另一说）', () => {
    expect(readFileSync('../../sources/text/yuxiaji.wikisource-r2637999.wiki', 'utf8')).toMatch(/酉不會客，賓主有傷/);
    expect(src('domain/plain.ts')).toMatch(/酉日不宜请客，古书说主人客人都受损/);
  });
  it('宝义制专伐：专日说吉（《淮南子》「專而有功」，只忌出兵），制日说平平', () => {
    expect(doc('knowledge/tianwen/B026-淮南子天文训.md')).toContain('以专从事，专而有功');
    const say = (d: string) => todayZiliao(d).sections.find((s) => s.id === 'baoyi')!.now;
    const find = (g: string[]) => { for (let t = Date.UTC(2026, 0, 1); ; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10), f = dayFacts(d); if (g.includes(f.gan + f.zhi)) return d; } };
    expect(say(find(['甲寅']))).toMatch(/专日.*古书多说吉，只忌出兵/);
    expect(say(find(['甲戌']))).toMatch(/制日.*平平/);
  });
  it('节俗：春联写在除夕，不写在初一；中元说明有的地方七月十四就办', () => {
    expect(JIESU.春节).not.toMatch(/春联/);
    expect(JIESU.除夕).toMatch(/贴春联/);
    expect(JIESU.中元节).toMatch(/七月十四/);
  });
});

// 形近字（己已巳、戊戌戍、甲申、壬王）印错的格子：照本书正文、别的书和推法改过，原来印的字写在表上面
describe('9.01 典籍表格里印错的格子', () => {
  const G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥', JIA = Array.from({ length: 60 }, (_, i) => G[i % 10] + Z[i % 12]);
  const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const book = (f: string) => doc(`dianji/${f}`).replace(/\r/g, '').split('\n');
  it('《协纪辨方书》月表 720 天的日头：干支、纳音、宝义制专伐、建除都合推法', () => {
    const NY = '海中金 炉中火 大林木 路傍土 剑锋金 山头火 涧下水 城头土 白蜡金 杨柳木 井泉水 屋上土 霹雳火 松柏木 长流水 沙中金 山下火 平地木 壁上土 金箔金 覆灯火 天河水 大驿土 钗钏金 桑柘木 大溪水 沙中土 天上火 石榴木 大海水'.split(' ');
    const W = '木火土金水', wx = (c: string) => (G.includes(c) ? G.indexOf(c) >> 1 : [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4][Z.indexOf(c)]);
    const fa = (gz: string) => '专宝制伐义'[(wx(gz[1]) - wx(gz[0]) + 5) % 5];
    const L = book('B007-表.md'), bad: string[] = [];
    let n = 0, m = -1, k = 0;
    for (const l of L) {
      if (l.startsWith('## ')) { m = MON.indexOf(l.match(/^## 月表·(.+?)月/)?.[1] ?? ''); k = 0; continue; }
      const c = m >= 0 && l.match(/^\| ((.)(.)(...)([宝义制专伐])(?:专)?(.)日) \|/);
      if (!c) continue;
      const gz = JIA[k], want = gz + NY[k >> 1] + fa(gz) + '建除满平定执破危成收开闭'[(Z.indexOf(gz[1]) - ((m + 2) % 12) + 12) % 12];
      // 书上自己的写法：沙中金一处作「砂石金」，井泉水七月作「泉中水」
      const got = (c[2] + c[3] + c[4] + c[5] + c[6]).replace('砂石金', '沙中金').replace('泉中水', '井泉水').replace('路旁土', '路傍土');
      if (got !== want) bad.push(`${MON[m]}月 ${c[1]} 应为 ${want}`);
      n++; k++;
    }
    expect(W.length).toBe(5);
    expect(bad).toEqual([]);
    expect(n).toBe(720);
  });
  it('各书按月排的神煞：横排、竖排的表都合同一套排法', () => {
    const W: Record<string, string> = {
      天德合: '壬巳丁丙寅己戊亥辛庚申乙', 月德合: '辛己丁乙辛己丁乙辛己丁乙', 月空: '壬庚丙甲壬庚丙甲壬庚丙甲', 月恩: '丙丁庚己戊辛壬癸庚乙甲辛', 月厌: '戌酉申未午巳辰卯寅丑子亥', 归忌: '丑寅子丑寅子丑寅子丑寅子',
      天罡: '巳子未寅酉辰亥午丑申卯戌', 河魁: '亥午丑申卯戌巳子未寅酉辰', 荒芜: '巳酉丑申子辰亥卯未寅午戌', 独火: '巳辰卯寅丑子亥戌酉申未午', 血忌: '丑未寅申卯酉辰戌巳亥午子', 冰消瓦解: '巳子丑申卯戌亥午未寅酉辰',
      朱雀黑道: '卯巳未酉亥丑卯巳未酉亥丑', 司命黄道: '戌子寅辰午申戌子寅辰午申', 要安: '寅申卯酉辰戌巳亥午子未丑', 普护: '申寅酉卯戌辰亥巳子午丑未', 福生: '酉卯戌辰亥巳子午丑未寅申', 益后: '子午丑未寅申卯酉辰戌巳亥', 续世: '丑未寅申卯酉辰戌巳亥午子', 六合: '亥戌酉申未午巳辰卯寅丑子',
    };
    const row = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.replace(/[（(].*?[）)]/g, '').trim());
    const mon = (c: string) => MON.indexOf(c.replace(/月.*$/, ''));
    const bad: string[] = [];
    let n = 0;
    const see = (at: string, name: string, seq: string[]) => {
      const want = W[name];
      if (!want || seq.some((c) => c.length !== 1)) return;
      n++; // 写成坤艮乾巽、「无」「—」的那几格不比
      if (seq.some((c, k) => (G + Z).includes(c) && c !== want[k])) bad.push(`${at} ${name}：${seq.join('')} 应为 ${want}`);
    };
    for (const f of readdirSync('../../docs/dianji').filter((x) => x.endsWith('.md'))) {
      const L = book(f);
      for (let i = 0; i < L.length; i++) {
        if (!L[i].startsWith('|') || L[i - 1]?.startsWith('|')) continue;
        const R: string[][] = [];
        for (let j = i; L[j]?.startsWith('|'); j++) R.push(row(L[j]));
        const H = R[0], body = R.slice(2), across = MON.map((_, m) => H.findIndex((c) => mon(c) === m)), down = MON.map((_, m) => body.findIndex((r) => mon(r[0]) === m));
        if (!across.includes(-1)) for (const r of body) see(`${f}:${i + 1}`, r[0], across.map((k) => r[k] ?? ''));
        if (!down.includes(-1)) H.forEach((h, c) => c && see(`${f}:${i + 1}`, h, down.map((k) => body[k][c] ?? '')));
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(100);
  });
  it('《永吉通书》：天帝过宫照二十四山一格一格走，九土鬼三处同一串', () => {
    const s = doc('dianji/B078-表.md'), i = s.indexOf('|节气|天帝到|'), dao = s.slice(i).split('\n').slice(2, 26).map((l) => l.split('|')[2].trim());
    expect(dao.join('')).toBe('艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬子癸丑');
    const tu = [...s.matchAll(/^\|九土鬼\|(.+)$/gm)].map((m) => m[1].trim().split(' ').sort().join(' '));
    expect([tu.length, new Set(tu).size]).toEqual([3, 1]);
  });
  it('腊日：《鳌头通书》两处写法不同（卷二「戌」、卷四「戊」），两张表都说明，不替古人改字', () => {
    const s = doc('dianji/B013-表.md');
    expect(s.includes('|法|冬至後第三戌|') && s.includes('王侯腊（冬至後第三戊，')).toBe(true);
    expect(s.match(/这部书两处写法不同/g)).toHaveLength(2);
  });
});

describe('9.05 「《某某》说」照原书', () => {
  it('安碓磨：《星历考原》「修碓硙」只忌建破平收，闭日是「穿井」「开渠」忌的', () => {
    const L = doc('dianji/B008-表.md').split('\n');
    const ji = (n: string) => L.find((l) => l.startsWith(`| ${n} |`))!;
    expect(ji('修碓硙')).not.toMatch(/闭/);
    expect(ji('穿井')).toMatch(/闭/);
    const rows = eventMonth('2027-03', 'andui').days.filter((d) => d.jianchu === '闭');
    expect(rows.length).toBeGreaterThan(0);
    for (const d of rows) expect(JSON.stringify(d)).not.toContain('安碓磨忌');
  });
  it('河上翁杀：《剋择讲义》即「回头贡杀」，伤的是本人；《造命宗镜集》说男家退财、女家穷。没有哪部书说对公公不利', () => {
    expect(doc('knowledge/zeri/B050-剋择讲义.md').includes('又称**河上翁杀**；犯之大凶，不能制化。理：择日四柱三合全局，回头杀本命')).toBe(true);
    expect(doc('knowledge/zeri/B089/07-¶9891-10767-卷十一杂用类.md').includes('犯者男家退财、女家穷')).toBe(true);
    expect(plainLine('《剋择讲义》六十女：年月日午戌寅全，犯丁丑女河上翁杀（三字全凶）')).toContain('对本人不利');
    expect(say('这天逢属鸡的新郎的「河上翁杀」')).toContain(`「河上翁杀」（${HE_SHANG}）`);
  });
  it('猖鬼日：别的书也有，日子不同、只忌上任应试，不说「别的书没这说法」', () => {
    const s = say('这天是《造命宗镜集》说的「猖鬼日」，书说百事不宜，别的书没这说法，只提醒');
    expect(s).toContain('《鳌头通书》等书的猖鬼日是另外几天，只忌上任、应试');
    expect(doc('knowledge/zeri/B013/part4-丧葬与山向.md').includes('猖鬼败亡：戊辰 戊寅 戊子 戊午 辛巳 辛丑 己丑 己亥 庚戌 壬戌 丁卯，忌上官应试出兵')).toBe(true);
  });
});

describe('9.02 同一个神煞名，各处白话是同一句或它的前半句', () => {
  const bare = (x: string) => x.replace(/^(?:古书|老书|旧)说/, ''), full: Record<string, string> = {};
  const table = Object.fromEntries([...src('domain/shenPlain.ts').matchAll(/\['([^']+)', '([^']+)'\]/g)].flatMap((m) => m[1].split(' ').map((k) => [k, m[2]])));
  for (const t of [GLOSS, XIONG_GLOSS, SIXTY, table, { 河上翁杀: HE_SHANG }]) for (const [k, v] of Object.entries(t)) if (bare(v).length > bare(full[k] ?? '').length) full[k] = v;
  const same = (k: string, v: string) => bare(full[k]).startsWith(bare(v));
  it('几张表：plain.ts 三张、shenPlain.ts 一张、河上翁杀', () => {
    expect(Object.keys(table).length).toBeGreaterThan(130);
    const bad = [GLOSS, XIONG_GLOSS, SIXTY, table].flatMap((t) => Object.entries(t).filter(([k, v]) => !same(k, v)).map(([k, v]) => `${k}：${v} ≠ ${full[k]}`));
    expect(bad).toEqual([]);
  });
  it('句子里直接写的「某某（古书说……）」也照表', () => {
    const names = Object.keys(full).sort((a, b) => b.length - a.length).join('|'), bad: string[] = [];
    let n = 0;
    for (const f of ['say.ts', 'share.ts', 'shenPlain.ts', 'plain.ts'])
      for (const m of src(`domain/${f}`).matchAll(new RegExp(`(${names})日?」?（((?:古书|老书|旧)说[^（）$]+)）`, 'g'))) { n++; if (!same(m[1], m[2])) bad.push(`${f} ${m[1]}：${m[2]} ≠ ${full[m[1]]}`); }
    expect(n).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
  it('六十女的名目：分享「时辰不要选」、详情那句、河上翁杀，说的都是表里那句', () => {
    for (const [k, v] of Object.entries(SIXTY)) {
      expect(plainLine(`《剋择讲义》六十女：年月日午戌寅全，犯丁丑女${k}（三字全凶）`), k).toContain(v);
      if (k !== '孤辰寡宿') expect(hourBanSay([`按《剋择讲义》看女方的出生年，今年、本月、这天已有午、戌，时辰不要选寅时，否则犯「${k}」`]), k).toContain(`寅时（${v}）`);
    }
    expect(HE_SHANG.startsWith(SIXTY.河上翁杀)).toBe(true);
  });
  it('出生年的空亡日、羊刃，太阳时、太阴时：页面、分享、时辰都是同一个说法', () => {
    expect(plainXz('本命旬空日（甲子旬空戌亥）')).toMatch(/「空亡」日，老书算小不利/);
    expect(src('domain/share.ts')).toContain('出生年的空亡日（老书算小不利）');
    expect(GLOSS.空亡.startsWith('老书算小不利')).toBe(true);
    expect(plainXz('本命羊刃日（甲命刃在卯）')).toContain('「羊刃」日（小有不利）');
    expect(plainLine('卯为女方本命（甲）羊刃：《选择求真》称四柱切忌多见')).toContain('「羊刃」（小有不利）');
    expect(say('太阳时（《乌兔经》说；诸家注以为不是真太阳，只作参考）').slice(3)).toBe(say('太阴时（《乌兔经》说；诸家注以为不是真太阴，只作参考）').slice(3));
  });
});

describe('9.04 节俗：各地不一样的照实说，各页说的一样', () => {
  const S = seasons('2026-12-24', true), what = (k: string) => S.find((x) => x.key === k)!.what, day = (d: string, n: string) => jiesuOf(d).find(([k]) => k === n)![1];
  it('正月初三、冬至、端午、小年：今日页的节俗和过年安排、提醒说的是同一件事', () => {
    for (const w of ['赤狗日', '台湾、闽南习俗这天不出门拜年访客、不办喜事', '广东叫「赤口」，也不去拜年']) for (const t of [what('chusan'), day('2027-02-08', '赤狗日')]) expect(t).toContain(w);
    for (const t of [what('dongzhi'), JIESU.冬至]) expect(t).toContain('北方多吃饺子，南方多吃汤圆'); // 闽南、台湾、潮汕也吃汤圆，不只江南
    for (const t of [what('duanwu'), JIESU.端午节]) expect(t).toContain('赛龙舟');
    for (const t of [what('xiaonian') + what('xiaonian2'), day('2027-01-30', '北方小年') + JIESU.祭灶日]) expect(t).toMatch(/南方多在.*廿四.*北方多在.*廿三/s);
  });
  it('除夕是正月初一的前一天（腊月只有廿九的年份也对），各处同一天', () => {
    for (let y = 2025; y <= 2045; y++) {
      const eve = seasons(`${y}-01-01`, true).find((x) => x.key === 'chuxi')!.date, next = new Date(Date.parse(eve) + 864e5).toISOString().slice(0, 10);
      expect([y, dayFacts(eve).festival, dayFacts(next).lunarLabel]).toEqual([y, '除夕', '正月初一']);
    }
  });
});
