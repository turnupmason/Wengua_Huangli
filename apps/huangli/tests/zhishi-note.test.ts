import { describe, expect, it } from 'vitest';
import { shichenOf } from '../server/shichen';
import type { EventId } from '../src/domain/almanacShared';

// 创始人 2026-12-13：《选择》直时图的校记（「原印……讹」「疑……重出或讹」）只留在典籍，选日子时辰「其他书的说法」不再出（推翻第三轮 J-02 保留校勘结论那一处）
describe('《选择》直时图校记不上选日子', () => {
  it('第十三轮回归 k 原复现（出殡 12-22、安葬 12-24、修坟 12-16、动土 12-17、搬家 12-08）与一个月逐日：时辰各栏没有校记字眼', () => {
    const BAD = /校记|原印|讹|疑衍|疑「|重出|脱「/;
    const cases: [EventId, string][] = [['chubin', '2026-12-22'], ['anzang', '2026-12-24'], ['gaizang', '2026-12-16'], ['dongtu', '2026-12-17'], ['banjia', '2026-12-08']];
    for (let i = 1; i <= 31; i++) cases.push(['jiaqu', `2027-01-${String(i).padStart(2, '0')}`]);
    for (const [ev, d] of cases)
      for (const h of shichenOf(d, ev).hours) expect([...h.other, ...h.ref, ...h.notes].join('；'), `${ev} ${d} ${h.zhi}`).not.toMatch(BAD);
  });
});
