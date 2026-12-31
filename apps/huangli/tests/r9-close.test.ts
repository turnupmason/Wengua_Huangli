/**
 * 第九轮收尾（创始人 2026-12-21「你把这个处理好」）：事项「应试赴考」改叫「考试面试」，和今日页快捷按钮同名（ios17pm-6）。
 * 规则集 1.41.1 只改名字；老叫法仍搜得到。
 */
import { describe, expect, it } from 'vitest';
import { EVENT_LIST, RULESET } from '../src/domain/almanacShared';
import { searchEvents } from '../src/domain/eventSearch';
import { EVENTS } from '../server/yuxiaji';

describe('考试面试改名', () => {
  it('选日子、服务器同一个名字，规则集 1.41.1', () => {
    expect(EVENT_LIST.find((e) => e.id === 'kaoshi')?.label).toBe('考试面试');
    expect(EVENTS.find((e) => e.id === 'kaoshi')?.label).toBe('考试面试');
    expect(Number(RULESET.version.split('.')[1])).toBeGreaterThanOrEqual(41); // 1.41.1 起
  });
  it('老叫法应试、赴考、应试赴考仍落到考试面试', () => {
    for (const q of ['应试', '赴考', '应试赴考']) expect(searchEvents(q).hits.map((h) => h.id), q).toContain('kaoshi');
  });
  it('面试的提示用新名字', () => {
    expect(searchEvents('面试').hits[0].note).toBe('面试当天看「考试面试」，入职报到看「上任入职」');
  });
});
