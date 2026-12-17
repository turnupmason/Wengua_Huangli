/** 断语最后一道（2026-12-17 创始人：说话跟真人一样，不重复、不说内部的话）。 */
import { describe, expect, it } from 'vitest';
import { dropSaid, say } from '../src/domain/say';
import { oneVoice, plainVotes } from '../src/domain/plain';

describe('断语说人话', () => {
  it('同一个开头只说一次', () => {
    expect(oneVoice('老通书说这天逢「月破日」，诸事难成；老通书说这天逢「三杀」，稍有不利')).toBe('老通书说这天逢「月破日」，诸事难成；又逢「三杀」，稍有不利');
  });
  it('去掉讲算法、凑数的话', () => {
    expect(say('老通书说这天逢「三杀」（只这一部书这么说），稍有不利')).toBe('老通书说这天逢「三杀」，稍有不利');
    expect(say('当天值日的九星「角己」是凶星，古书说办大事碰上它不吉（已算进等级，原话见「各书怎么说」）')).toBe('当天值日的九星「角己」是凶星，古书说办大事碰上它不吉');
  });
  it('几部书怎么说：不说「没有一部说可以」「其余几部没有提到」', () => {
    expect(plainVotes({ yes: [], no: ['玉匣记', '协纪辨方书', '臞仙'] })).toBe('说到的 3 部古书都说不宜');
    expect(plainVotes({ yes: ['协纪辨方书'], no: [] })).toMatch(/^只有《协纪.*》说到，说可以$/);
    expect(plainVotes({ yes: ['协纪辨方书', '臞仙', '董公选择日要览'], no: ['玉匣记'] })).toBe('3 部古书说可以，只有《玉匣记》说不宜');
  });
  it('别处已说过的「老通书说这天逢……」不再单列', () => {
    const xs = [{ text: '《玉匣记》说不宜：这天是月破日（与本月相冲），诸事不宜' }, { text: '老通书说这天逢「月破日」，诸事难成' }, { text: '老通书说这天逢「天火」，稍有不利' }];
    expect(dropSaid(xs).map((x) => x.text)).toEqual([xs[0].text, xs[2].text]);
  });
});
