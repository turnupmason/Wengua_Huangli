import { afterEach, describe, expect, it, vi } from 'vitest';
import { FAN, JIAN } from '../src/domain/fantiData';
import { follow, initialLang, setLang, toFan } from '../src/domain/fanti';

describe('简转繁（D-0019 第 12 条）', () => {
  it('字表一一对应', () => expect([...JIAN].length).toBe([...FAN].length));

  it('常见界面句子', () => {
    expect(toFan('今日宜忌')).toBe('今日宜忌');
    expect(toFan('按要办的事选日子，点击看原文与原始依据')).toBe('按要辦的事選日子，按此看原文與原始依據');
    expect(toFan('这一天本身怎么样')).toBe('這一天本身怎麼樣');
    expect(toFan('为什么宜、为什么忌')).toBe('為什麼宜、為什麼忌');
    expect(toFan('会员状态没取到')).toBe('會員狀態沒取到');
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

  it('简体首屏不遍历节点；繁体转换一次读取称呼，动态日期读屏说明可还原', async () => {
    const key = 'huangli.jia.v2';
    const original = localStorage.getItem(key);
    localStorage.setItem(key, JSON.stringify({ sets: [{ name: '张晓' }] }));
    document.body.innerHTML = '<button aria-description="张晓 已过">选日子</button>'.repeat(42);
    const walk = vi.spyOn(document, 'createTreeWalker');
    const read = vi.spyOn(Storage.prototype, 'getItem');
    try {
      setLang('jian', false);
      expect(walk).not.toHaveBeenCalled();
      setLang('fan', false);
      const button = document.querySelector('button')!;
      expect(button.getAttribute('aria-description')).toBe('张晓 已過');
      expect(button.textContent).toBe('選日子');
      expect(read.mock.calls.filter(([k]) => k === key)).toHaveLength(1);
      button.setAttribute('aria-description', '张晓 还没满月');
      await tick();
      expect(button.getAttribute('aria-description')).toBe('张晓 還沒滿月');
      setLang('jian', false);
      expect(button.getAttribute('aria-description')).toBe('张晓 还没满月');
      expect(button.textContent).toBe('选日子');
    } finally {
      walk.mockRestore();
      read.mockRestore();
      if (original === null) localStorage.removeItem(key);
      else localStorage.setItem(key, original);
    }
  });

  it('界面、引文、原文块都转；标了 data-nofan 的块与输入框不转；换回简体复原', async () => {
    document.body.innerHTML = `
      <button title="点一下换">选日子</button>
      <p class="alm-quote">择吉日而后发</p>
      <details class="alm-orig"><summary>点击看原文与原始依据</summary><p>玉匣记：宜搬家</p></details>
      <div class="dj-md"><p>书里说：「择吉日而后发」，后来</p><blockquote>择日而后发</blockquote></div>
      <p id="nf">规范简化字<span data-nofan>「郑」「咏」</span></p>
      <input placeholder="输入梦里见到的" value="头发">
      <textarea>这里</textarea>`;
    setLang('fan', false);
    const $ = (s: string) => document.querySelector(s)!;
    expect($('button').textContent).toBe('選日子');
    expect($('button').getAttribute('title')).toBe('點一下換');
    expect($('summary').textContent).toBe('按此看原文與原始依據');
    // 第三轮 K-01：古书引文是简体录入的，繁体页一律转，不再夹着简体
    expect($('.alm-quote').textContent).toBe('擇吉日而後發');
    expect($('.alm-orig p').textContent).toBe('玉匣記：宜搬家');
    expect($('.dj-md p').textContent).toBe('書裡說：「擇吉日而後發」，後來');
    expect($('.dj-md blockquote').textContent).toBe('擇日而後發');
    expect($('#nf').textContent).toBe('規範簡化字「郑」「咏」');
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
    expect($('.alm-quote').textContent).toBe('择吉日而后发');
    expect(follow('黄历')).toBe('黄历');
  });

  it('「周」「四」分成两个文字节点也转成「週四」；「周公」不动（第三轮 K-04）', async () => {
    const small = document.createElement('small');
    small.append('周', '四');
    const gong = document.createElement('p');
    gong.append('周', '公解梦');
    document.body.append(small, gong);
    setLang('fan', false);
    expect(small.textContent).toBe('週四');
    expect(gong.textContent).toBe('周公解夢');
    // 后来插进页面的也一样（React 先建好整个元素再插入）
    const late = document.createElement('small');
    late.append('周', '末');
    document.body.append(late);
    await tick();
    expect(late.textContent).toBe('週末');
  });
});

/**
 * 错转词表（第三轮 K-02、K-03、K-06）：用户在繁体页上实际看到的错转，逐条钉住。
 * 新发现的错转加在这里，再补 fanti.ts 的 WORDS。
 */
const WRONG: [string, string][] = [
  // 第三轮 K-01 抽查典籍一简多繁（后、发、钟、里、云……）
  ['月将神后', '月將神后'],
  ['之后', '之後'],
  ['发际', '髮際'],
  ['钟义明按', '鐘義明按'],
  ['注：钟按《通书》', '注：鍾按《通書》'],
  ['钱钟书', '錢鍾書'],
  ['黄钟', '黃鐘'],
  ['行十里、百里、万里', '行十里、百里、萬里'],
  ['书里', '書裡'],
  ['每度里数', '每度里數'],
  ['可用。一云宜封拜', '可用。一云宜封拜'],
  ['《葬经》云此日不吉', '《葬經》云此日不吉'],
  ['历法云值月建', '曆法云值月建'],
  ['黑云', '黑雲'],
  ['系辞', '繫辭'],
  ['谷将星', '穀將星'],
  ['龙相斗', '龍相鬥'],
  ['北斗', '北斗'],
  ['奏准删除', '奏准刪除'],
  ['洪范', '洪範'],
  ['范蠡', '范蠡'],
  ['出军征伐、西征', '出軍征伐、西征'],
  ['象征', '象徵'],
  // K-02：天干的阴阳不是晒干
  ['阳干顺行，阴干逆行', '陽干順行，陰干逆行'],
  ['晒干、晾干、阴干', '曬乾、晾乾、陰干'],
  // K-03
  ['历尽一生荣辱', '歷盡一生榮辱'],
  ['鬼谷子', '鬼谷子'],
  ['不能干预', '不能干預'],
  ['谷价', '穀價'],
  ['江东谷熟', '江東穀熟'],
  ['三五年内见寡妇丑事', '三五年內見寡婦醜事'],
  ['丑时、丑日', '丑時、丑日'],
  ['周公解梦', '周公解夢'],
  // K-06 港台用词
  ['新账号登录', '新帳號登入'],
  ['退出登录', '登出'],
  ['邮箱地址', '電郵地址'],
  ['可以粘贴给家人', '可以貼上給家人'],
  ['获取验证码', '取得驗證碼'],
  ['手机号登录', '手機號碼登入'],
  ['手机号码', '手機號碼'],
  ['预览即打印内容', '預覽即列印內容'],
];
it.each(WRONG)('错转词表：%s → %s', (j, f) => expect(toFan(j)).toBe(f));

it('港澳用「裏」「着」「西曆」，台湾与其他地区用「裡」「著」', async () => {
  const spy = vi.spyOn(navigator, 'language', 'get').mockReturnValue('zh-HK');
  try {
    vi.resetModules();
    const hk = await import('../src/domain/fanti');
    expect(hk.toFan('这里空着，公历')).toBe('這裏空着，西曆');
  } finally {
    spy.mockRestore();
    vi.resetModules();
  }
  expect(toFan('这里空着，公历')).toBe('這裡空著，公曆');
});

it('样式认的栏目名不跟着转繁体（转了以后客户单排版全散，2026-12-30）', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/domain/fanti.ts', 'utf8'), css = readFileSync('src/ui/pro.css', 'utf8');
  const attrs = [.../const ATTRS = \[([^\]]*)\]/.exec(src)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  // 转繁体的属性，样式里不能拿简体字去认
  for (const a of attrs) for (const m of css.matchAll(new RegExp(`\\[${a}[*^$]?=["']([^"']+)`, 'g'))) expect(toFan(m[1]), m[0]).toBe(m[1]);
  // 栏名改由样式给繁体：转了会变样的，每个都有一行
  for (const k of ['公历', '农历', '时辰', '简要理由', '依据与所忌']) expect(css).toContain(`:lang(zh-Hant) .pro-print.print-wrap .ps-table tbody td[data-k="${k}"]::before { content: '${toFan(k)}'; }`);
});
