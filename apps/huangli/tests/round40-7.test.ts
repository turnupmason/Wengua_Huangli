/** 第三十三批第 7 组：官网介绍页、择吉专页、分享落地页、更新记录。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { eventMonth, teaserOf } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { RATING_BOOKS, type AlmanacDuizhao, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { bookRows, bookTally } from '../src/domain/booksSay';
import { BOOKS } from '../src/domain/dianjiBooks';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/\r/g, '').replace(/&nbsp;/g, ' ');

describe('介绍页「从头推一遍」：每一格都是程序算的', () => {
  const covers = [...page.matchAll(/<span class="tome"><b class="shu">([^<]+)<\/b>((?:<i class="[\w ]+">[^<]+<\/i>)+)<\/span><small>([^<]+)</g)];
  it('八本书封：名字、次序同评级用的那八部，朝代照典籍书目', () => {
    expect(covers.map((m) => m[1])).toEqual([...RATING_BOOKS]);
    const era: Record<string, string> = { 玉匣记: 'B018', 协纪辨方书: 'B007', 诹吉便览: 'B066', 鳌头通书: 'B013', 臞仙肘后神枢: 'B079', 董公选择日要览: 'B015', 剋择讲义: 'B050' };
    for (const [, name, , said] of covers) if (era[name]) expect(BOOKS[era[name]].era.replace(/[为，]/g, ''), name).toContain(said.replace('官修', ''));
  });
  it('搬家、开业、理发三件，八部书各盖什么章，和「每部书怎么说」一格不差', () => {
    ([['banjia', '搬家'], ['kaiye', '开业'], ['titou', '理发']] as [EventId, string][]).forEach(([e, label], i) => {
      const day = eventMonth('2027-04', e).days[16] as AlmanacJudgedData;
      const rows = bookRows(duizhaoOf('2027-04-17', e) as AlmanacDuizhao, day, e, label);
      const says = new Map(rows.map((r) => [r.name.replace(/[《》]/g, ''), r.says]));
      for (const [, name, stamps] of covers) {
        const stamp = [...stamps.matchAll(/<i class="(\w+)(?: shu)?">([^<]+)<\/i>/g)][i];
        const want = name === '剋择讲义' ? '复核' : ({ yes: '宜', no: '忌', mute: '没提', same: '宜' } as const)[says.get(name)!];
        expect(stamp[2], `${label}·${name}`).toBe(want);
        expect(stamp[1]).toBe(({ 宜: 'yi', 忌: 'ji' } as Record<string, string>)[want] ?? 'mu');
      }
      // 下面逐条写的，正好是说了话的那几部
      const list = page.split(`<div class="verdict" id="${['move', 'open-shop', 'haircut'][i]}"`)[1].split('</ul>')[0];
      for (const r of rows) if (r.says === 'yes' || r.says === 'no') expect(list, r.name).toContain(r.name.replace('《协纪辨方书》', '《协纪》'));
      expect((list.match(/<i class="yi">/g) ?? []).length, label).toBe(day.zonghe!.yes.length);
      expect((list.match(/<i class="ji">/g) ?? []).length, label).toBe(day.zonghe!.no.length);
    });
  });
  it('农历、三柱照历法算', () => {
    const l = Solar.fromYmd(2027, 4, 17).getLunar();
    expect(page).toContain(`<div>农历${l.getMonthInChinese()}月${l.getDayInChinese()}<div class="gz shu"><span>${l.getYearInGanZhi()}年</span><span>${l.getMonthInGanZhi()}月</span><mark>${l.getDayInGanZhi()}日</mark></div></div>`);
  });
});

describe('首屏答案卡「几部书说可以」：和点进去看到的同一个数', () => {
  it('官网那份预告（scope=month）的 say 就是 App「每部书怎么说」头一句；App 自己那份照旧给全文、不带 say', () => {
    for (const [e, m] of [['banjia', '2027-01'], ['kaiye', '2027-04'], ['titou', '2027-01'], ['chuxing', '2027-02']] as [EventId, string][]) {
      const site = teaserOf(m, e, undefined, null, undefined, undefined, false, undefined, undefined, 'month');
      const app = teaserOf(m, e, undefined, null, undefined, undefined, false, undefined, undefined, 'now');
      const open = app.lead?.books ? app.lead : app.best!;
      const books = open.books!;
      const tally = bookTally(bookRows(books.duizhao, books.judged, e, ''));
      expect([site.best!.date, site.lead?.date].includes(open.date), e).toBe(true);
      expect(site.lead?.date === open.date ? site.lead.say : site.best!.say, e).toBe(tally.split('；')[0]);
      expect(open.say).toBeUndefined();
      if (site.spring) expect(site.spring.before!.say).toMatch(/^\d 部书/);
    }
  });
  it('页面把这句单放一行，没有的（结婚、领证、出错）空着', () => {
    expect(page).toContain('<span class="ask-b"></span>');
    expect(page).toContain("el('b').textContent = b || ''");
  });
});
