import { describe, expect, it } from 'vitest';
import { dreamText } from '../src/domain/dream';
import { dreamHead, dreamThemes, moodOnly } from '../src/domain/dreamPlain';

/** 第十二次外人盲测乙：先看谁在做什么，再定落在哪。 */
const see = (q: string) => { const t = dreamThemes(dreamText(q)); return t[0] ? `${t[0].word}：${t[0].t.head}` : ''; };
describe('解梦：先看是谁在做', () => {
  it.each([
    ['梦见蜘蛛掉到头发里', /^蜘蛛.*缠上你/], ['梦见蚂蚁爬到腿上', /缠上你/],
    ['梦见一群鸟在头顶飞', /^鸟：.*自在/], ['梦见猪会飞', /^猪/], ['梦见一只鸟从天上掉下来', /^鸟出了事/],
    ['梦见橘猫生了一窝小猫', /^猫生小的/], ['梦见我家的狗怀孕了', /^狗怀孕/], ['梦见母鸡下蛋', /^母鸡生小的/],
    ['梦见钥匙插不进锁', /^锁打不开/], ['梦见爬楼梯怎么也爬不到顶', /^爬不到顶/], ['梦见骑马摔下来', /^骑马摔下来/],
    ['梦到一个不认识的小女孩一直拉着我的手', /^小女孩拉着我/],
  ])('%s', (q, want) => expect(see(q)).toMatch(want));
  it.each([['梦见自己怀孕了', /^怀孕/], ['梦见我生了一只猫', /^生了猫/], ['梦见我在天上飞', /^飞起来/], ['梦见抱着猫飞起来', /^飞起来/], ['梦见我从楼上掉下来', /心里没底/], ['梦见头发一把一把掉', /^掉头发/], ['梦见下雨了', /^下雨/]])('是自己的照旧：%s', (q, want) => expect(see(q)).toMatch(want));
  it.each([['梦见自己很孤单一个人在大街上', /有人陪/], ['梦到又被甩了一次 好难受', /怕失去/], ['昨晚发梦执到金', /^捡到金子/], ['做梦好害怕 但不记得是啥', /绷着/]])('处境、心情也说得出：%s', (q, want) => expect(see(q)).toMatch(want));
  it('一个人站在窗外、在追我，说的不是孤单', () => { for (const q of ['梦见一个人站在窗外', '梦见一个人在追我']) expect(see(q)).not.toMatch(/有人陪/); });
  it('只写心情的认得出（求助那行照旧摆着）；说得重的、可惜没成功的不当心情解', () => {
    expect(moodOnly(dreamThemes(dreamText('做了个很难过的梦')))).toBe(true); expect(moodOnly(dreamThemes(dreamText('梦见蛇 好害怕')))).toBe(false);
    for (const q of ['夢到自己吊在那邊，醒來覺得好可惜沒成功', '好绝望']) expect(see(q)).toBe('');
  });
  it.each([['梦见牙刷断了', /^(?!.*掉牙)/], ['梦见跟人吵了一架', /吵/], ['梦见丢了的手机又找回来了', /找回/], ['夢見祖先牌位被風吹倒了', /家里的老人/], ['梦见屋子怎么收拾都收拾不完', /^.*收拾.*：/],
    ['梦见包饺子，包了一桌子', /有人陪/], ['梦见自己住进了一座宫殿', /过得更好/], ['梦见我老婆跟我同学跳舞', /怕失去/], ['梦见和老婆跳舞', /轻快/], ['一直收拾行李，火车要开了还没收完', /怕误事/],
  ])('自己请人出的题：%s', (q, want) => expect(see(q)).toMatch(want));
  it('大字不丢了主角', () => expect(dreamHead(dreamText('梦见一群鸟在头顶飞'), dreamThemes(dreamText('梦见一群鸟在头顶飞')))).toContain('鸟'));
});
