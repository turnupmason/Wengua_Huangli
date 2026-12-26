// @vitest-environment jsdom
/** 每天那条提醒的七条规矩（D-0044）：六种人、早上和晚上，各走 60 天，中间隔几天重开 App。设 OUT=文件 把全文写出来自己读。 */
import { appendFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REST } from '../src/domain/talk';
import { forMeDays } from '../src/services/forMe';
import { loadStore, meBirth } from '../src/services/jia';
import { readTalks } from '../src/services/talk';
import { PEOPLE, phone, server, walk } from './round13-M-walk';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (x: { notifications: typeof phone.notices }) => { phone.notices = [...x.notifications]; } } }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); server(); });

const gap = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const next = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
/** 当天的数：钟点、出远门避开几点（十七轮 N18-A）、胎神在哪、倒数、排到头那句，不算重句。 */
const NUM = /^((平常)?(见面|办事|花钱|出门)(顺|缓一缓)$|平常办事好时辰|平常办事挑|办事的好钟点在|平常办事，放在|平常的事放|办平常事，|平常办事，|钟点挑 |非办不可就挑 |跑长途避开|出远门不算好走|非走不可的，避开|回来的路上避开|胎神在[^，]+$|往后的，打开|要走的，|\S+还有 \d+ 天)/;
const LEAD = /(见面|办事|花钱|出门)(顺|缓一缓)[：。]/; // 句号：一条四十五个字，放不下冒号后面那截的只说到这儿（r35h-1，30 天重走第十一批）
/** 再添最短的「见面顺。」就过四十五个字（D-0047 第 127、159 条）。 */
const full = (body: string) => body.length + 4 > 45;
/** 有那个问题的晚上只留两句，月忌这类先说「明天照常过」，不提哪一格（r35h-1）。 */
const ASK = /点开看。/, CALM = /明天(照常过|平常事照做|平常日子照过)，(大事改天，)?老黄历里叫/;

describe.each(Object.keys(PEOPLE).flatMap((who) => ['08:00', '21:00'].map((daily) => [who, daily] as const)))('%s %s', (who, daily) => {
  it('七条规矩', async () => {
    const night = daily === '21:00', wid: { d: string; t: string; yi: string[]; lead?: string }[] = [];
    const all = await walk(who, { daily, picked: true }, async (day) => {
      const w = (JSON.parse(phone.widget) as { days: { d: string; t: string; yi: string[] }[] }).days[0];
      expect(w.d).toBe(day);
      const birth = meBirth(loadStore().sets[loadStore().cur] ?? {});
      const f = birth ? (await forMeDays(birth, day, 1))[0] : undefined;
      wid.push({ ...w, lead: f && LEAD.exec(readTalks().find((t) => t.d === day)?.say ?? '')?.[0].slice(0, -1) });
    });
    if (process.env.OUT) appendFileSync(process.env.OUT, `\n\n==== ${who} ${daily}（${all.length} 条）\n${all.map((x) => `${x.at.slice(5)} ${x.title}｜${x.body}`).join('\n')}`);
    const xs = all.filter((x) => /^(明天)?周./.test(x.title)).map((x) => ({ ...x, d: night ? next(x.at.slice(0, 10)) : x.at.slice(0, 10), lead: LEAD.exec(x.body) }));
    expect(xs.length).toBeGreaterThan(50);
    const led = xs.filter((x) => x.lead);
    for (const [i, x] of xs.entries()) {
      const at = `${x.at} ${x.title}｜${x.body}`, before = xs[i - 1];
      // 1 不和昨天同一格，七天最多两回
      if (x.lead && before?.lead && gap(x.d, before.d) === 1) expect(x.lead[1], at).not.toBe(before.lead[1]);
      if (x.lead) expect(led.filter((y) => y.lead![1] === x.lead![1] && gap(x.d, y.d) >= 0 && gap(x.d, y.d) < 7).length, at).toBeLessThanOrEqual(2);
      // 2 出门缓的不打头；说远路改天的先说近处；不一边叫远门改天一边给跑长途的钟点
      expect(x.body).not.toMatch(/出门缓|车少动/);
      expect(x.body, at).not.toMatch(/^也/); // 头一句放不下的，不拿「也适合…」开头（r35h-1）
      if (/长途避开/.test(x.body)) expect(x.body, at).not.toMatch(/(远|长途)[^。]*(改天|换一天|往后)/);
      // 3 缓一缓不连着两天
      if (x.lead?.[2] === '缓一缓' && before && gap(x.d, before.d) === 1) expect(before.lead?.[2], at).not.toBe('缓一缓');
      // 4 二十天内没有一模一样的句子
      for (const s of x.body.split('。').map((v) => v.replace(/^[今明]天/, '')).filter((v) => v && !NUM.test(v) && !/^回老家|日子定好了/.test(v) /* 两趟回老家，各说各的 */)) {
        const again = xs.slice(0, i).find((y) => gap(x.d, y.d) < 20 && y.body.split('。').some((v) => v.replace(/^[今明]天/, '') === s));
        expect(again?.at, `${at}\n重了：${s}`).toBeUndefined();
      }
      // 5 早上不叫人睡觉、回家；晚上说明天
      if (who !== '坐月子') expect(x.body, at).not.toMatch(REST);
      if (night) { expect(x.title).toMatch(/^明天/); expect(x.body, at).not.toMatch(/今天/); } else expect(x.body.replace(/^明天回老家[^。]*。|小事放明天更顺/g, '') /* 定好的事前一天早上就说，叫他今晚装好（第 14 组：每件事说自己那几样） */ /* 早上说小事放哪天，近的就是明天（L06f-5） */, at).not.toMatch(/明天|今晚/);
      // 点开就展开「为什么」的，通知里真问了那一句（合并时丢过）
      if (/&why=1$/.test(x.hash)) expect(x.body, at).toContain('？点开看');
      // 6 已经过了的钟点不写
      if (!night) for (const m of x.body.matchAll(/\d+–(\d+)/g)) expect(Number(m[1]), at).toBeGreaterThan(8); // 正走着的那段照写，和首页一字不差（第十四轮）
      // 特别的日子
      if (/除夕|正月初[一二三]$/.test(x.title.replace(/，[^，]*$/, (v) => (/除夕/.test(v) ? v : '')))) expect(x.body, at).not.toMatch(/动身|出远门|见客户|跑一趟|另挑日子/);
      if (who === '怀着的') expect(x.body, at).not.toMatch(/出门|远路|出远门|长途/);
      if (who === '坐月子' && x.d < '2027-01-31') expect(x.body.replace(/是小宝满月，恭喜[^。]*。/, '') /* 满月当天照说（r23f-6） */, at).not.toMatch(/上班|出门|买菜|走亲戚|满月/);
    }
    expect(led.filter((x) => x.lead![2] === '缓一缓').length).toBeLessThanOrEqual(xs.length / 3);
    if (PEOPLE[who].jia) { expect(led.length + xs.filter((x) => !x.lead && full(x.body)).length).toBeGreaterThan((who === '坐月子' ? 7 : 20) - (night ? 5 : 1)); expect(led.length).toBeGreaterThan(who === '坐月子' ? 2 : 12); } // 能办事的日子好钟点一定写（D-0047 第 159 条），四格那句放不下就减，这样的日子算进来。坐月子四格不写「顺」（r13-B6），又是一周一排、不看前几天说过什么（第二十九批），打头的天数少；有问题的晚上只说两句，再少几天
    // 7 同一天，小组件、首句拿来打头的和提醒是同一格、同一件宜的事
    for (const w of wid) {
      const x = xs.find((y) => y.d === w.d);
      if (!x) continue;
      const head = LEAD.exec(x.body);
      if (!head && (CALM.test(x.body) || (night && ASK.test(x.body)))) continue; // 只说「照常过」和那个问题的晚上，没有哪一格可比
      if (!head && w.lead && full(x.body)) continue; // 真放不下才许少说这一句；放得下还丢了的照样不过
      expect(w.lead?.replace('平常', ''), `${w.d} 首句｜${x.body}`).toBe(head ? head[1] + head[2] : undefined);
      if (who === '怀着的') continue; // 大字是胎神在哪
      if (head) expect(w.t, x.body).toContain(head[1] + head[2]);
      else expect(w.t, x.body).not.toMatch(/顺|缓一缓/);
    }
  }, 120000);
});
