/** 第十轮 F5 组：日课单、分享、开通页（改法见各条编号）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NEW_TYPES } from '../src/domain/pro';
import { NOT_INDOOR, shuOf, zxPlain } from '../src/ui/ProView';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8').replace(/\r\n/g, '\n');

describe('日课单', () => {
  it('p17-11、p19-7：丧事日课排在最后，不夹在喜事中间', () => {
    expect(NEW_TYPES[NEW_TYPES.length - 1]).toBe('sangshi');
    expect(NEW_TYPES[0]).toBe('marriage');
  });
  it('v12-T6：冲家里人写「属猴的我妈」，对不上格式的原样留着', () => {
    expect(shuOf('家里的我妈（属猴）')).toBe('属猴的我妈');
    expect(shuOf('合伙人（属马）')).toBe('属马的合伙人');
    expect(shuOf('新郎')).toBe('新郎');
  });
  it('v12-B3：室内装修核对单只滤掉破土、盖房那几条', () => {
    for (const s of ['小犯土日忌动土', '保吕风日：老说法忌动土建屋', '土痕日']) expect(NOT_INDOOR.test(s)).toBe(true);
    for (const s of ['这天冲属鸡的人', '这天是月破日', '装修时避开五黄方位']) expect(NOT_INDOOR.test(s)).toBe(false);
  });
  it('p17-6：定稿的客户单不再劝人另挑一天，挑日子时仍说可以另挑', () => {
    const notes = ['坐向专忌（《剋择讲义》子山）：星曜杀日，书说日犯大忌'];
    expect(zxPlain(notes, '房子', true)).toMatch(/不影响这天的等级，照用/);
    expect(zxPlain(notes, '房子', true)).not.toMatch(/另挑|再请/);
    expect(zxPlain(notes, '房子')).toMatch(/另挑/);
  });
  it('p17-1、v12-N5：定日后先选时辰再去下一项；没选时辰的定稿前逐件给按钮', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('focusField(`pro-hour-${it.id}`)');
    expect(s).toContain('goTo(`pro-hour-${it.id}`)');
  });
});
