/** 全新 350 句（mang7c）里解梦、典籍取错的几条，和大屏看图的十殿表。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dreamMissed, dreamThemes } from '../src/domain/dreamPlain';
import { askedWord, libAnswer } from '../src/domain/searchTerms';

const top = (q: string) => dreamThemes(q)[0]?.word ?? '';
const say = (q: string) => dreamThemes(q).map((x) => x.t.say + (x.t.todo ?? '')).join('');

it('两样撞在一起，取对的那样', () => {
  expect(top('梦见牙齿一颗一颗往下掉')).toMatch(/牙/);
  expect(top('梦见丧尸追我，我带着我妈跑')).toMatch(/追|丧尸/);
  expect(say('梦见丧尸来了，我带着我妈跑')).not.toMatch(/已经不在/);
  expect(top('梦见孩子从楼上掉下来')).toMatch(/孩子/);
});

it.each(['梦见大白鲨', '梦见一个漂亮的小女孩', '梦见中了五百万', '连续三天梦见同一个人', '老是做噩梦'])('认得：%s', (q) => {
  expect(dreamThemes(q).length).toBeGreaterThan(0);
});

it('时间词不当梦里的东西', () => {
  expect(dreamMissed('梦见下周考试', ['考试']).join()).not.toMatch(/下周/);
  expect(dreamMissed('半年没联系的朋友，梦见他了', ['朋友', '他']).join()).not.toMatch(/半年/);
});

it('典籍：问法剥掉，用那个词现成的解释；剩下的词认不得就照原话', () => {
  const known = (w: string) => !!libAnswer(w);
  expect(['本命年要注意什么', '太岁怎么化解', '看风水的书', '结婚为什么要合八字', '杨公忌能不能搬家'].map((q) => askedWord(q, known))).toEqual(['本命年', '太岁', '风水', '合八字', '杨公忌']);
  expect(['家暴怎么办', '孩子走丢怎么办', '本命年'].map((q) => askedWord(q, known))).toEqual(['', '', '']);
  for (const b of ['梅花易数', '渊海子平', '鲁班经', '三命通会', '阳宅三要']) expect(libAnswer(b)?.say).toContain(`没收《${b}》`);
  expect(libAnswer('桃花')?.say).toContain('姻缘');
});

it('指去的小标题书里都有；十殿表五殿写全王名', () => {
  const doc = (b: string) => readFileSync(`../../docs/dianji/${b}.md`, 'utf8');
  for (const q of ['桃花', '梅花易数', '鲁班经', '阳宅三要']) for (const g of libAnswer(q)!.go) {
    const p = new URLSearchParams(g.href.split('?')[1]);
    if (p.get('s')) expect(doc(p.get('b')!), q).toMatch(new RegExp(`^#+ ${p.get('s')}`, 'm'));
  }
  expect(doc('B018')).toMatch(/\| 正月初八 \| 五殿阎罗天子 \|/);
});
