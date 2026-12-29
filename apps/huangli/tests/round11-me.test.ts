import { describe, expect, it } from 'vitest';
import { dreamText } from '../src/domain/dream';
import { dreamThemes, themeTitle } from '../src/domain/dreamPlain';
const head = (q: string) => { const t = dreamThemes(dreamText(q), 5); return [themeTitle(t.slice(0, 1)), t[0]?.t.head]; };
describe('第十一轮：解梦', () => {
  it('r21-1：掉头发的几种说法同一个结论', () => {
    for (const q of ['梦见脱发', '梦见头发一直掉', '头发掉光了', '梦到掉发']) expect(head(q)).toEqual(head('掉头发'));
    expect(head('我把头发剪光了')[0]).toBe('头发剪坏了');
  });
  it('p21-N6：去世又活过来，不叫人只管打电话', () => {
    const t = dreamThemes(dreamText('外婆去世了又活过来跟我说话'), 5)[0];
    expect(t.word).toBe('外婆去世又回来');
    expect(t.t.todo).toContain('已经不在了的');
  });
  it('r35-1：死机、累死不是梦见死；真的去世照旧', () => {
    expect(dreamText('电脑死机文件全没了')).not.toContain('死');
    expect(dreamText('累死我了还在爬山')).not.toContain('死');
    expect(head('朋友淹死了')[0]).toBe('朋友去世');
  });
});
