import { expect, it } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS, showLabel } from '../src/domain/almanacShared';
import { EVENT_TERMS, searchEvents } from '../src/domain/eventSearch';
import { toFan } from '../src/domain/fanti';
import { cleanDoc } from '../src/domain/dianjiClean';

const visible = EVENT_LIST.filter(e => !HIDDEN_EVENTS.includes(e.id));
it('可挑的每个事项都有搜索用语，不增删事项', () => {
  expect(visible).toHaveLength(117); // 1.31.0 加裁寿衣（D-0027 第 7 条）；1.30.0 加烧灵屋、安灵屋、附葬祖坟、修方（D-0026 第 5 条）
  expect(Object.keys(EVENT_TERMS).sort()).toEqual(visible.map(e => e.id).sort());
});
it('原合并名称保留两项，单查寿材和生基时分别指向对应事项', () => {
  const ids = (word: string) => searchEvents(word).hits.map(e => e.id);
  expect(ids('合寿木开生坟')).toEqual(['shoumu', 'shengji']);
  expect(ids('做寿材')).toEqual(['shoumu']);
  expect(ids('修生基')).toEqual(['shengji']);
});
it.each(visible)('简繁原名与常用说法都能找到 $label', ({ id, label }) => {
  const words = [showLabel(label), ...(EVENT_TERMS[id] ?? [])];
  for (const q of new Set([...words, ...words.map(toFan)])) {
    const answer = searchEvents(q);
    expect(answer.hits.map(e => e.id), q).toContain(id);
    expect(answer.none, q).toBeUndefined();
  }
});
it('协纪书目不展示空白校对残句，不改变下文行号', () => {
  const source = '| 项 | 内容 |\n|---|---|\n| 书 | 原书 |\n|  | 正文止于 ****； |\n\n## 起例\n原文';
  const text = cleanDoc(source, {}, 'knowledge/zeri/B007-协纪辨方书.md');
  expect(text).not.toContain('正文止于');
  expect(text.split('\n').indexOf('## 起例')).toBe(5);
});

it('清除空页码，保留正文、行号及代码示例', () => {
  const src = '附录从 **** 起，先讲文字。\n- ****：坐孤向虚凡事大吉。\n```\n****：示例\n```';
  const doc = cleanDoc(src, {}, 'knowledge/notes.md');
  expect(doc.split('\n')).toEqual(['附录先讲文字。', '- 坐孤向虚凡事大吉。', '```', '****：示例', '```']);
});
