/**
 * 第八轮第二轮修复组 pro2（日课单）：独立回归 reg/pro.md、pick.md、share.md 归日课单的各条。
 * 每条对着回归里的复现写；只用虚构资料。页面接线的几条（卡片、核对单、定稿区）另有前后对照截图，这里核源码里的接法。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, waitFor } from '@testing-library/react';
import * as api from '../src/services/api';
import { candBound, candCap, newCommission, noCandWhy, orderWarnings, prevBound, saveCommission, xzGoodTail, type Commission } from '../src/domain/pro';
import { nv60Notes, ProView } from '../src/ui/ProView';
import { HUIBI_HOME } from '../server/b050';
import { toFanFor } from '../src/domain/fanti';
import { say, sayLite } from '../src/domain/say';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
const pv = src('ui/ProView.tsx');

describe('pro#1 K3-3：繁体台湾、人在海外', () => {
  it('后面注了当地钟点的「北京時間」不再加「台灣同一時間」，不出两层括号', () => {
    const tw = toFanFor('tw');
    expect(tw('北京时间 22:10（当地 1月5日 6:10）交小寒')).toBe('北京時間 22:10（當地 1月5日 6:10）交小寒');
    expect(tw('北京时间 22:10（当地同一时间）交小寒')).not.toMatch(/台灣同一時間/);
    // 人在台湾（不注当地钟点）照旧
    expect(tw('北京时间 22:10 交小寒')).toBe('北京時間（台灣同一時間）22:10 交小寒');
  });
});

describe('pro#5 F12、T6.2、T2.3：六十女、回头贡杀合成一句白话', () => {
  const raw = [
    '《剋择讲义》六十女：丁丑女逢戌日半吉——犯三刑（闽台通书口径，只作提醒）',
    '《剋择讲义》六十女：年月日已有午戌，丁丑女河上翁杀——时辰勿取寅时',
    '《剋择讲义》六十女：年月日已有戌，丁丑女孤辰寡宿——时辰勿取寅时',
    '《剋择讲义》六十女：年月日已有未，丁丑女箭刃——时辰勿取丑时',
    '年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时',
    '这天是黄道日',
  ];
  it('婚嫁安床：一句说完，时辰不重复，不叫新娘「女主人」，不留原话', () => {
    const out = nv60Notes(raw, '新娘', '新郎');
    expect(out).toContain('这天是黄道日');
    const six = out.filter((x) => x !== '这天是黄道日');
    expect(six).toHaveLength(1);
    expect(six[0]).toBe('按《剋择讲义》看新娘的出生年（丁丑）：这天按闽台通书只算半吉；时辰不要选寅、丑时');
    expect(out.join()).not.toMatch(/六十女|勿取|闽台通书口径|女主人|回头贡杀只差一字/);
  });
  it('回头贡杀是事主（新郎）的，另说一句按谁的生肖', () => {
    const out = nv60Notes(['年月日已有午戌，属虎的事主回头贡杀只差一字：时辰勿取寅时'], '新娘', '新郎');
    expect(out).toEqual(['按新郎的生肖（属虎），时辰不要选寅时']);
  });
  it('没有这几条的原样返回', () => {
    expect(nv60Notes(['甲', '乙'], '女主人')).toEqual(['甲', '乙']);
  });
  it('核对单「（好上加好，算高一等）」不再出现，说「所以更好」', () => {
    const j = { level: '吉', ji: [], zonghe: { tier: '上吉', base: '次吉', why: ['说宜：甲、乙、丙；说忌：无', '和女主人很合，升一等成「上吉」'], yes: ['甲', '乙', '丙'], no: [], key: [], xz: { cls: '命重', veto: [], minor: [], good: ['日支午与女主人本命寅三合'], notes: [] } } } as unknown as AlmanacJudgedData;
    const t = xzGoodTail(j);
    expect(t).not.toMatch(/算高一等|好上加好/);
    if (t) expect(t).toBe('，所以更好');
  });
  it('卡片、核对单都接上了 nv60Notes', () => {
    expect(pv).toMatch(/const nv60 = nv60Notes\(notesOf\(d\)[\s\S]*cardNotes0 = nv60\.filter/);
    expect(pv).toMatch(/const notes = xz \? nv60Notes\(mergeNotes\(/);
  });
});

describe('pro#3、pro#4、pro#6：带入、定稿区摘要、合伙人称呼', () => {
  it('pro#3：带入单身那一套，清掉女主人生日和「以女主人为主」', () => {
    expect(pv).toMatch(/isZhai\(c\.type\) \? \{ nvBirth: undefined, nvTime: undefined, nvTz: undefined, nvLead: undefined \}/);
  });
  it('pro#4：定稿区摘要那一句过 tidy（说法清理），不露「这件事升等只看主事的那一位」', async () => {
    // 2026-12-25：原来核源码写法，外面多包一层 tidy 就不认；改成照画出来的字核对
    const day = { date: '2027-01-23', ganzhi: '壬寅', lunarLabel: '腊月十六', jianchu: '除', level: '吉', reasons: [], cautions: [], ji: [], zonghe: { tier: '次吉', key: [0], yes: ['玉匣记'], no: [], dengdi: null, why: [''], xz: { cls: '通用', veto: [], minor: [], good: [], notes: [] } } } as never;
    const events = vi.spyOn(api, 'fetchEvent').mockImplementation(async (month) => ({ days: month === '2027-01' ? [day] : [], nextGood: null, yearWarn: [] }));
    const basis = vi.spyOn(api, 'fetchBasis').mockResolvedValue({ rows: [], judged: day });
    try {
      const c = { ...newCommission('marriage', '2027-01'), office: '某某堂', master: '某师傅', couple: { groom: '亥', bride: '' }, items: ['anchuang'], choices: { anchuang: { date: '2027-01-23' } } } as Commission;
      saveCommission(c);
      const box = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />).container;
      await waitFor(() => expect(box.querySelector('.pro-summary .pro-warn')?.textContent).toMatch(/新郎（属猪）六合，也相破，不碍事/));
      expect(box.textContent).not.toMatch(/升等只看主事|这个六合不加分/);
    } finally { events.mockRestore(); basis.mockRestore(); localStorage.clear(); }
    expect(sayLite('这天和新郎（属猪）既六合又相破（这件事升等只看主事的那一位，这个六合不加分；相破只提醒）')).toBe('这天和新郎（属猪）六合，也相破，不碍事');
  });
  it('pro#6：相破、相害那句合伙人用 partnerLabel', () => {
    expect(pv).toMatch(/p\.rel === '合伙人' \? partnerLabel\(p\.name\)/);
  });
});

describe('pro#7 K13-1、R5-3：冲不主事的那位，核对单和卡片同一判法', () => {
  it('核对单按 chongHead 的判法：好日子、服务器没为冲这一位否决或降等的，不打 ✕，印「留意即可」', () => {
    expect(pv).toMatch(/const softChong = \(w: string\) => c\.type !== 'marriage' && isGood\(j\) && !\(grave && chongWang\(j\)\) && !\(xz\?\.minor \?\? \[\]\)\.some\(\(x\) => CHONG_DOWN_RE\.test\(x\)\) && !hardChong\(w\)/);
    expect(pv).toMatch(/minorWho\.includes\(w\) && !softSaid\(w\)\)\.map\(\(w\): \[string, string\] => \['·', `这天冲\$\{w\}，留意即可`\]\)/);
  });
});

describe('pro#8 K11-1：反了的自定后项不把还没定的中间项卡成 0 天', () => {
  it('开工 2/17 已定、安灶自定 1/3（早于开工）：安门的上限不按安灶算', () => {
    const c = { ...newCommission('zhuangxiu', '2027-01'), choices: { dongtu: { date: '2027-02-17' }, anzao: { date: '2027-01-03', custom: true } } } as Commission;
    const at = (id: string) => c.choices[id]?.date;
    expect(candBound(c, 'anmen', at)?.date).toBe('2027-03-19'); // 没填工期按两个月，安门从开工后约一个月起（盲审五 w57m-13）
    expect(candCap(c, 'anmen', at)).toBeUndefined();
    // 没反的照旧卡：安灶自定 3/1，安门不晚于它
    // 第九轮 J4：没填工期按两个月，安门从 3/19 起，安灶自定在那之后（3/25）才卡
    const c2 = { ...c, choices: { ...c.choices, anzao: { date: '2027-03-25', custom: true } } } as Commission;
    expect(candCap(c2, 'anmen', (id) => c2.choices[id]?.date)?.date).toBe('2027-03-25');
  });
});

describe('pro#9 N6：开店日课安门不和装修开工同一天', () => {
  it('开店：安门的下限是装修开工之后（不含同一天）；同一天定稿前提醒', () => {
    expect(prevBound('kaidian', 'anmen', (id) => (id === 'dongtu' ? '2027-02-17' : undefined))?.strict).toBe(true);
    const w = orderWarnings('kaidian', (id) => (id === 'dongtu' || id === 'anmen' ? '2027-02-17' : undefined)).map((x) => x.text).join('\n');
    expect(w).toMatch(/装修开工和安门（装店门）定在同一天（2月17日）/);
    // 装修入伙不变（没填工期只提醒，候选照列同一天）
    expect(prevBound('zhuangxiu', 'anmen', (id) => (id === 'dongtu' ? '2027-02-17' : undefined))?.strict).toBe(false);
  });
});

describe('pro#10 N5：婚期没定时纳采卡不推荐暂按的婚期当天', () => {
  it('betterLater 跟着婚期排的只看婚期之前', () => {
    expect(pv).toMatch(/TIERS\.indexOf\(tierOf\(x\)\) <= 1 && \(!toWed \|\| beforeCap\(x\.date, toWed\)\)/);
    // 卡头「排在首位的……只是「平」；1月23日是「次吉」」同样不点婚期当天
    expect(pv).toMatch(/const nearFlat = [^\n]*TS\.indexOf\(tierOf\(d\)\) <= 1 && \(d\.date > good\[0\]\.date \|\| [^\n]*\) && \(!toWed \|\| beforeCap\(d\.date, toWed\)\)/); // 第十轮 p19-8：只跟更晚的比，才好说「等得起选…」；另一件（安葬、出殡）已定在的那天也认（s10m-2）
  });
});

describe('pro#11 N7：丧事家用版不叫人找师傅、不印操作说明', () => {
  it('homeSay 换掉「请师傅看」「在意的请师傅再看」；单子上去掉「填了…会自动算进去」', () => {
    // 第九轮 DB：服务器原句已是家常话（修6），ProView 里这两条替换匹配不到、已删；直接核服务器原句
    expect(HUIBI_HOME).toMatch(/（各家讲究不同，按自家习惯；在意的可以再请懂行的人看）/);
    expect(pv).toMatch(/\.replace\(\/请师傅\/g, '请懂行的人'\)/);
    expect(pv).toMatch(/\.replace\(\/（填了过世的人的生日会自动算进去）\/g, ''\)/);
  });
});

describe('pro#13 K7-5、y2-T1：0 候选「退一步」一段', () => {
  it('不讲升一等、妨夫月、判为伪托', () => {
    const seg = pv.slice(pv.indexOf('const tui = tuiYiBu('), pv.indexOf('调不了的民间常先暂厝'));
    expect(seg).not.toMatch(/tuiUp\(|hunLax\(/);
    expect(seg).toMatch(/（按新娘的生肖算）/);
  });
});

describe('share#3 y3-T3：家用版不说「委托的月份」', () => {
  it('家用版一句', () => {
    // 第九轮 J5（w10-T4、x7-T4、z15-T5）：专业版也不说「已超出委托的月份」，家用、专业同一句（直说跟着哪一件）
    expect(pv).toContain('bound?.strict ? `排在${after}之后。`'); // 第三十三批写短：从哪个月起、看几个月，前一句已说
    expect(pv).not.toContain('已超出委托的月份');
  });
});

describe('pick#4 y3-B1：按日期挑的安灶、安床，胎神月同档排后', () => {
  it('lateOne 认胎神（taishenPrefer），最上面那张说为什么让开', () => {
    expect(pv).toMatch(/const tsLate = \(d: Judged\) => \(!!prefer && 'notTop' in prefer && prefer\.of\(d\) < 2\)/); // 第九轮 J2（k13-B1）：另加安灶日胎神在灶
    expect(pv).toMatch(/const lateOne = \(d: Judged\) => gone\(d\) \|\| lateAny\(c, it\.id, d, urgent\) \|\| tsLate\(d\) \|\|/); // 第十轮 p18-2：交节当天只同级排后，和胎神等同列
    expect(pv).toMatch(/const lateAny = .*=> lateDay\(d\) \|\|/); // 第二十九批：按婚期往前挑的也认同一份
  });
});

describe('pick#10 R9-2：0 候选不把同一年的年克山家说两遍', () => {
  it('换年后又犯的，前面已按那一年说过的不再说', () => {
    const yk = (date: string, gz: string) => ({ date, ganzhi: '甲子', level: '吉', reasons: [], cautions: [], ji: [], zonghe: { tier: '凶', why: [], yes: [], no: [], key: [], xz: { cls: '葬事', veto: [`今年逢年克山家（${gz}年）`], minor: [], good: [], notes: [] } } }) as unknown as AlmanacJudgedData;
    const days = [yk('2027-03-10', '丁未'), yk('2027-04-10', '丁未')];
    const s = noCandWhy(days, '2027-01-01', { type: 'zaozang', grave: true, shan: '子', later: '2028-07-10', nextDown: { year: 2027, why: ['今年逢年克山家（丁未年）'] } });
    expect((s.match(/年克山家/g) ?? []).length).toBe(1);
    expect(s).toMatch(/最早能办的日子见下面/);
  });
});

describe('pick#11 R9-4：坐山表「利」又注「年剋」的说清', () => {
  it('ShanPanel 有那一句', () => {
    expect(pv).toMatch(/《永吉》标「利」，同一格又注了「年剋」：候选日的好坏按几部书合看，年克山家照算/);
  });
});

describe('pick#16 R13-1：嫁娶卡「偏冲天嗣……书说偏冲权用」说白话', () => {
  it('say、sayLite 都换', () => {
    const raw = '《剋择讲义》：女方戊寅命偏冲天嗣（寅日，天嗣落寅申巳亥，书说偏冲权用）';
    for (const f of [say, sayLite]) {
      const t = f(raw);
      expect(t).not.toMatch(/偏冲|天嗣|权用|戊寅命/);
      expect(t).toMatch(/这天冲到按新娘出生年推的「子女星」（不是生肖相冲），老书说对求子稍有不顺，不得已时可以用/); // D-0037 Q5 说法
    }
  });
});

describe('pro#1 K3-3：海外交节句不出两层括号（bjLocal）', () => {
  it('服务器已写「当地…（北京时间…）」的，括号里那个不再注当地', async () => {
    const { bjLocal } = await import('../src/domain/almanacShared');
    expect(bjLocal('只有当地 6:10（北京时间 22:10）以后能用', '2027-01-05', 'America/Los_Angeles')).toBe('只有当地 6:10（北京时间 22:10）以后能用');
    expect(bjLocal('北京时间 22:10 交小寒', '2027-01-05', 'America/Los_Angeles')).toMatch(/^当地 1月5日 6:10（北京时间 22:10）交小寒$/) // 补做2（x17-T2）;
  });
});

describe('pro#12 K14-4、N9：同一件事不说两遍', () => {
  it('《玉匣记》说不宜里已说杨公忌，「不利」里那条去掉；旧讲究名目下面逐条说了的不再列', async () => {
    const { oneSay } = await import('../src/ui/ProView');
    const bad = ['值日的奎宿，老说法不吉', '这天逢杨公忌（老说法里一年十三天的凶日；《玉匣记》说诸事不宜，《协纪辨方书》《诹吉便览》认为不可靠），按老规矩差一些'];
    expect(oneSay(bad, ['这天逢杨公忌（老说法里一年十三天的凶日，《玉匣记》说诸事不宜）'])).toEqual(['值日的奎宿，老说法不吉']);
    expect(oneSay(bad, [])).toEqual(bad);
    const tip = ['还有几条旧讲究说这天不太好（傍四废日、地空日），所以差一些'];
    expect(oneSay(tip, ['这天是傍四废日：《造命宗镜集》说比正四废还凶', '《剋择讲义》：这天逢地空日，书里说能化解'])).toEqual(['还有几条旧讲究说这天不太好，所以差一些']);
    expect(oneSay(tip, ['这天是傍四废日'])).toEqual(tip);
  });
});

describe('pick#9 R7-4、F06：开业开店日课第一件从最近的好日子排起', () => {
  it('第一件按日期挑（nearOrder，除夕、初一不当第一张），不再好的在前', async () => {
    expect(pv).toMatch(/const firstNear = isShop\(c\.type\) && !bound && KE_TYPES\[c\.type\]\.items\.find\(\(i\) => c\.items\.includes\(i\.id\)\)\?\.id === it\.id;/);
    expect(pv).toMatch(/urgent \|\| byNear \? nearOrder\(/);
    const { nearOrder } = await import('../src/domain/pro');
    const d = (date: string, tier: string) => ({ date, ganzhi: '甲子', level: '吉', cautions: [], ji: [], reasons: [], zonghe: { tier, why: [], yes: [], no: [], key: [] } }) as unknown as AlmanacJudgedData;
    expect(nearOrder([d('2027-02-05', '上吉'), d('2027-01-09', '次吉'), d('2027-02-02', '次吉')]).map((x) => x.date)).toEqual(['2027-01-09', '2027-02-02', '2027-02-05']);
  });
});
