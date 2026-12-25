/** 第三十三批第 7 组：官网介绍页、择吉专页、分享落地页、更新记录。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { RATING_BOOKS, type AlmanacDuizhao, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { bookRows } from '../src/domain/booksSay';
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
