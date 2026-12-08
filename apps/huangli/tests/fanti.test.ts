import { afterEach, describe, expect, it } from 'vitest';
import { FAN, JIAN } from '../src/domain/fantiData';
import { follow, initialLang, setLang, toFan } from '../src/domain/fanti';

describe('简转繁（D-0019 第 12 条）', () => {
  it('字表一一对应', () => expect([...JIAN].length).toBe([...FAN].length));

  it('常见界面句子', () => {
    expect(toFan('今日宜忌')).toBe('今日宜忌');
    expect(toFan('按要办的事选日子，点击看原文与原始依据')).toBe('按要辦的事選日子，點擊看原文與原始依據');
    expect(toFan('这一天本身怎么样')).toBe('這一天本身怎麼樣');
    expect(toFan('为什么宜、为什么忌')).toBe('為什麼宜、為什麼忌');
    expect(toFan('会员状态未取到')).toBe('會員狀態未取到');
  });

  it('一简对多繁按词', () => {
    expect(toFan('黄历')).toBe('黃曆');
    expect(toFan('农历十一月')).toBe('農曆十一月');
    expect(toFan('历史上')).toBe('歷史上');
    expect(toFan('剃胎发')).toBe('剃胎髮');
    expect(toFan('理发出发')).toBe('理髮出發');
    expect(toFan('以后再说')).toBe('以後再說');
    expect(toFan('祭后土')).toBe('祭后土');
    expect(toFan('天干地支')).toBe('天干地支');
    expect(toFan('打扫干净')).toBe('打掃乾淨');
    expect(toFan('冲鼠煞北')).toBe('沖鼠煞北');
    expect(toFan('丑时')).toBe('丑時');
    expect(toFan('纳采')).toBe('納采');
    expect(toFan('谷雨')).toBe('穀雨');
    expect(toFan('五行相克')).toBe('五行相剋');
    expect(toFan('这里')).toBe('這裡');
    expect(toFan('几点钟')).toBe('幾點鐘');
    expect(toFan('重复日')).toBe('重複日');
    expect(toFan('北斗')).toBe('北斗');
  });

  it('默认语言：港台澳与 zh-Hant 繁体，其余简体', () => {
    localStorage.removeItem('huangli.zt');
    for (const l of ['zh-HK', 'zh-TW', 'zh-MO', 'zh-Hant', 'zh-Hant-HK']) expect(initialLang({ language: l })).toBe('fan');
    for (const l of ['zh-CN', 'zh', 'en-US', 'zh-SG', '']) expect(initialLang({ language: l })).toBe('jian');
    localStorage.setItem('huangli.zt', 'jian');
    expect(initialLang({ language: 'zh-HK' })).toBe('jian');
    localStorage.removeItem('huangli.zt');
  });
});

describe('页面转换', () => {
  afterEach(() => {
    setLang('jian', false);
    document.body.innerHTML = '';
  });
  const tick = () => new Promise((r) => setTimeout(r, 0));

  it('界面转、原文与输入框不转、换回简体复原', async () => {
    document.body.innerHTML = `
      <button title="点一下换">选日子</button>
      <p class="alm-quote">择吉日而后发</p>
      <details class="alm-orig"><summary>点击看原文与原始依据</summary><p>玉匣记：宜搬家</p></details>
      <div class="dj-md"><p>书里说：「择吉日而后发」，后来</p><blockquote>择日而后发</blockquote></div>
      <input placeholder="输入梦里见到的" value="头发">
      <textarea>这里</textarea>`;
    setLang('fan', false);
    const $ = (s: string) => document.querySelector(s)!;
    expect($('button').textContent).toBe('選日子');
    expect($('button').getAttribute('title')).toBe('點一下換');
    expect($('summary').textContent).toBe('點擊看原文與原始依據');
    expect($('.alm-quote').textContent).toBe('择吉日而后发');
    expect($('.alm-orig p').textContent).toBe('玉匣记：宜搬家');
    expect($('.dj-md p').textContent).toBe('書裡說：「择吉日而后发」，後來');
    expect($('.dj-md blockquote').textContent).toBe('择日而后发');
    expect(($('input') as HTMLInputElement).value).toBe('头发');
    expect($('input').getAttribute('placeholder')).toBe('輸入夢裡見到的');
    expect($('textarea').textContent).toBe('这里');

    // 页面后来改的字（React 更新）照样转
    ($('button').firstChild as Text).data = '换个日子';
    const p = document.createElement('p');
    p.textContent = '会员';
    document.body.append(p);
    await tick();
    expect($('button').textContent).toBe('換個日子');
    expect(p.textContent).toBe('會員');

    setLang('jian', false);
    expect($('button').textContent).toBe('换个日子');
    expect(p.textContent).toBe('会员');
    expect($('summary').textContent).toBe('点击看原文与原始依据');
    expect(follow('黄历')).toBe('黄历');
  });
});
