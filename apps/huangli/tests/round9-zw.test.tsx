/**
 * 第六轮杂项组（zw）：会员试用改成一次（D-0023）、免费另给最近的周末好日子（第 31 点）、官网与 App 同一说法、
 * 断网只说一次、网络失败自动再取、「我家」资料不合法单说、断网时月历本机画农历、繁体不改用户填的名字。
 * 界面上的走查另见 e2e/zw.cjs。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { answerMember, answerTeaser, eventMonth, monthCells, teaserOf } from '../server/almanac';
import { localMonthCells } from '../src/domain/offlineMonth';
import { keepOwn, ownNamesIn, toFan } from '../src/domain/fanti';
import { HUANGLI_PRODUCTS, PRICE_LINE, TRIAL_NOTE, priceLine, priceText } from '../src/domain/products';
import { errText, fetchMonth } from '../src/services/api';
import { useNetOnce } from '../src/ui/common';
import { tierOf } from '../src/domain/almanacShared';

const site = readFileSync(resolve('../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');
const body = site.slice(site.indexOf('<body>'));

describe('会员试用改成一次（D-0023）：App、官网同一句', () => {
  it('订阅先免费试用 7 天、每个账号一次；不再有「新账号送 3 天」', () => {
    expect(HUANGLI_PRODUCTS.every((p) => p.trialDays === 7)).toBe(true);
    expect(TRIAL_NOTE).toBe('符合条件的账号可先免费试用 7 天，每个账号限一次。试用资格与首次扣款日以付款确认页为准。');
    expect(body).toContain(TRIAL_NOTE.replace(/。$/, ''));
    for (const s of [PRICE_LINE, priceLine('CN'), body]) expect(s).not.toMatch(/新账号|3 天免费|送 3 天|前 3 天/);
  });
  it('D-16：开通弹窗与锁卡用同一个价格半句', () => {
    expect(priceLine('CN')).toBe(`会员 ${priceText('CN')}，发卡行可能另收境外交易手续费。${TRIAL_NOTE}`); // 第九轮 U6（v5-T1）：锁卡上写了「约合」的补手续费半句，价格半句仍同一个
    expect(priceText('CN')).toBe('29.99 美元 / 年（约合人民币 ¥201，折合每月约 2.50 美元），或 5.99 美元 / 月（约 ¥40），按美元扣款');
  });
  it('D-21：官网价格段写退款规则见使用条款', () => {
    expect(body).toMatch(/退款规则见<a [^>]*href="\/terms#almanac"[^>]*>使用条款<\/a>/);
  });
});

describe('免费另给「最近的周末好日子」一天（第 31 点，D-09）', () => {
  const months = ['2027-01', '2027-02', '2027-03', '2027-05'];
  it('周末那天是周六或周日、不早于起算日、不是最好那天，等级和会员逐日的一样', () => {
    let seen = 0;
    for (const m of months)
      for (const e of ['titou', 'banjia', 'chuxing', 'kaiye'] as const) {
        const t = teaserOf(m, e, undefined, `${m}-01`);
        if (!t.weekend) continue;
        seen++;
        const d = new Date(`${t.weekend.date}T00:00:00Z`).getUTCDay();
        expect([0, 6]).toContain(d);
        expect(t.weekend.date.slice(0, 7)).toBe(m);
        expect(t.weekend.date).not.toBe(t.best?.date);
        const day = eventMonth(m, e).days.find((x) => x.date === t.weekend!.date)!;
        expect(tierOf(day)).toBe(t.weekend.tier); // 和会员看到的同一等级
        // 有好日子（上吉、次吉）时，周末这天也是好日子，不拿「平」充数
        if (t.top > 0) expect(['上吉', '次吉']).toContain(t.weekend.tier);
        // 是最近的一个：比它早的周末都不是好日子
        const earlier = eventMonth(m, e).days.filter((x) => x.date < t.weekend!.date && x.date >= `${m}-01` && [0, 6].includes(new Date(`${x.date}T00:00:00Z`).getUTCDay()) && (t.top > 0 ? ['上吉', '次吉'] : ['上吉', '次吉', '平']).includes(tierOf(x)));
        expect(earlier.filter((x) => x.date !== t.best?.date && !x.cautions.some((c) => /^(只有\S+以后能用|这天没有能用的时辰)：/.test(c)))).toEqual([]);
      }
    expect(seen).toBeGreaterThan(4); // 第九轮 X11（v3-B2）：调休上班的周末不算，少了一处
  });
});

describe('第六轮 M-17：「我家」资料不合法单说', () => {
  it('服务器 400 带原因 zhu；客户端说去改「我家」，不说没有这一天', () => {
    expect(answerMember({ kind: 'event', month: '2027-01', event: 'banjia', zhu: { gz: '甲子', shan: '坎' } })).toMatchObject({ status: 400, body: { error: 'zhu' } });
    expect(answerTeaser((k) => ({ m: '2099-12', e: 'banjia', shan: '坎' })[k] ?? null).status).toBe(400);
    expect(errText(new Error('almanac 400 zhu'), '择日')).toBe('择日查不到：这一套「我家」资料有误，请点开「我家」改正。');
    expect(errText(new Error('almanac 400 bad-request'), '择日')).toMatch(/可能没有这一天/);
  });
});

describe('第六轮 M-01：网络层失败自动再取一次', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('第一次断开、第二次成功：不报错', async () => {
    const f = vi.fn().mockImplementationOnce(() => Promise.reject(new TypeError('Load failed'))).mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ cells: monthCells('2031-07') }))));
    vi.stubGlobal('fetch', f);
    expect((await fetchMonth('2031-07')).length).toBeGreaterThan(27);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('设备说断网了：不再取，直接报', async () => {
    const on = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const f = vi.fn(() => Promise.reject(new TypeError('Load failed')));
    vi.stubGlobal('fetch', f);
    await expect(fetchMonth('2031-08')).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
    on.mockRestore();
  });
  it('服务器答了错（400）不重试', async () => {
    const f = vi.fn(() => Promise.resolve(new Response(JSON.stringify({ error: 'range' }), { status: 400 })));
    vi.stubGlobal('fetch', f);
    await expect(fetchMonth('2031-09')).rejects.toThrow('almanac 400 range');
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('第六轮 M-16：断网时本机画的农历、节气与服务器一致', () => {
  it('2026-12 到 2027-12 逐格：日期、农历日、节气、月首一致（节日简称要服务器，不比）', () => {
    for (let i = 0; i < 13; i++) {
      const m = `${2026 + Math.floor((11 + i) / 12)}-${String(((11 + i) % 12) + 1).padStart(2, '0')}`;
      const a = monthCells(m);
      const b = localMonthCells(m);
      expect(b.map((c) => c.date)).toEqual(a.map((c) => c.date));
      a.forEach((c, k) => {
        if (c.subKind !== 'fest') expect([b[k].sub, b[k].subKind]).toEqual([c.sub, c.subKind]);
      });
    }
  });
});

describe('第六轮 M-07：断网时同一页只说一次', () => {
  function Block({ rank, name }: { rank: number; name: string }) {
    return <p>{useNetOnce(new Error('offline'), rank) ? `网络断了，${name}暂时打不开` : `${name}：连上网后自动显示。`}</p>;
  }
  it('日历先说，黄历、时辰不再各说一遍；联网时的出错各说各的', () => {
    const on = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { unmount } = render(<><Block rank={3} name="黄历" /><Block rank={0} name="日历" /><Block rank={4} name="时辰" /></>);
    expect(screen.getAllByText(/网络断了/).map((e) => e.textContent)).toEqual(['网络断了，日历暂时打不开']);
    unmount();
    on.mockReturnValue(true);
    render(<><Block rank={3} name="黄历" /><Block rank={0} name="日历" /></>);
    expect(screen.getAllByText(/网络断了/)).toHaveLength(2);
    on.mockRestore();
  });
});

describe('第六轮 K-02：繁体不改用户填的称呼、人名、店名', () => {
  const jia = JSON.stringify({ cur: 0, sets: [{ name: '我们家', nanName: '阿杰', nvName: '小美', kids: [{ name: '团团' }], places: [{ name: '杰记铺', shan: '子', partner: { name: '阿华', year: 1990 } }] }] });
  it('从「我家」与委托里读出会被转的名字，转换时原样留下', () => {
    const names = ownNamesIn(jia, JSON.stringify([{ office: '某某堂', master: '某师傅', client: '乙女士' }]));
    expect(names).toContain('阿杰');
    expect(names).toContain('杰记铺');
    expect(names).toContain('阿华');
    expect(names).not.toContain('小美'); // 转了也不变的不用留
    expect(keepOwn('已按阿杰的出生年算，这天冲杰记铺', toFan, names)).toBe(`${toFan('已按')}阿杰${toFan('的出生年算，这天冲')}杰记铺`);
    expect(toFan('阿杰')).not.toBe('阿杰');
  });
});

describe('官网介绍页（N 区、第 27 点）与 App 一致', () => {
  it('N-02 首屏不放历法核对；N-14 写明 iPhone 版先上美区、其他地区先用网页版', () => {
    const hero = body.slice(body.indexOf('<section class="hero">'), body.indexOf('</section>'));
    expect(hero).not.toMatch(/香港天文台|42 天/);
    expect(body).not.toMatch(/42 天|原因都已查清/); // 创始人 2026-12-10：自言自语，删
    expect(body).toContain('香港天文台'); // 历法比对只在「为什么可信」说一次
    expect(hero).not.toMatch(/iPhone 版/);
    expect(body.slice(body.indexOf('id="faq"'))).toMatch(/iPhone 版将?先在?美区 App Store[^。]*其他地区[^。]*网页版/); // 官网 PR #10 改写了句子，意思不变
  });
  it('选日 FAQ 区分本机完整资料、查询条件和主动分享，不保证相合一定升等', () => {
    const faq = body.slice(body.indexOf('id="faq"'));
    expect(faq).toContain('完整资料保存在当前设备');
    expect(faq).toContain('时区标识或与世界标准时间的时差');
    expect(faq).toContain('勾选「家有孕妇」时，免费选日预告也会发送这个选项');
    expect(faq).toContain('家人称呼、生肖或生年干支');
    expect(faq).toContain('二维码和链接只带日期和时差');
    expect(faq).toContain('婚嫁等事项可能带双方生肖、父母是否健在的选项');
    expect(faq.match(/相合的日子可能升一等/g)).toHaveLength(2);
    expect(faq).not.toMatch(/相合的日子再?升一等/);
  });
  it('N-05 三张大卡维持今日吉凶、结婚、搬家；装修放第二排第一格', () => {
    const scenes = [...body.matchAll(/<article class="scene">[\s\S]*?<h3><a href="([^"]+)">([^<]+) ›<\/a>/g)];
    expect(scenes.map(m => m.slice(1))).toEqual([
      ['/huangli/app/', '今日吉凶'], ['/huangli/app/#/pick?e=jiaqu', '结婚'], ['/huangli/app/#/pick?e=banjia', '搬家'],
    ]);
    expect(body.slice(body.indexOf('<ul class="more">')).trimStart()).toMatch(/^<ul class="more">\s*<li><a href="[^"]+e=zhuangxiu"><b>室内装修/);
  });
  it('场景与计费周期分流，进入工具时不丢失用户选择', () => {
    for (const [id, label] of [['qiyue', '签约交易'], ['chuxing', '出行远行'], ['kaoshi', '考试、面试'], ['titou', '理发'] /* D-0038 第 7 条：显示名改「理发」 */, ['qifu', '祈福还愿'], ['shangliang', '上梁']]) {
      expect(body).toMatch(new RegExp('e=' + id + '">(<b>)?' + label));
    }
    for (const [period, label] of [['month', '月付'], ['year', '年付']]) {
      expect(body).toContain(`href="/huangli/app/#/pick?join=1&amp;plan=${period}">选${label}</a>`);
    }
  });
  it('N-04、N-07、N-08、N-09、N-10、N-11、N-12、N-13 各处说法', () => {
    expect(body).toMatch(/胎神在哪一处、哪个方位；在「我家」勾上家有孕妇/);
    expect(body).toContain('看这天对你家房子和家里人好不好'); // 2026-12-16 小白通读改写 // 句尾四字不拆行（2026-12-14）
    expect(body).toMatch(/本命年、犯不犯太岁/);
    expect(body).toContain('href="/huangli/app/#/tuisuan/zuoqi"');
    expect(body).toContain('竖排红单；有安葬的为白底');
    expect(body).toContain('发微信、WhatsApp');
    expect(body).not.toMatch(/冲到另一位(家人的)?降一等/);
    expect(body).toMatch(/冲到其他家人（[^）]+）只提醒、不降等/g);
    expect(body).toContain('<a class="ml" href="#method">方法与依据 ›</a>');
    expect(site).toMatch(/\.more-h small a\.ml \{[^}]*min-height: 44px/);
  });
  it('N-06 平板起三张卡并排（720 起是网格）', () => {
    const mq = site.slice(site.indexOf('@media (min-width: 720px)'), site.indexOf('@media (min-width: 1024px)'));
    expect(mq).toMatch(/\.scenes \{ grid-auto-flow: row; grid-template-columns: repeat\(3/); // 第十轮 p15-12：手机起就是网格（横滑），三张卡分界线对齐
  });
  // 第七轮 x2（fix14 K8）：最好的那天就是周末、或本月没有周末好日子时不另给，介绍页照实写
  // D-0038 第 2 条：最好那天的「每部书怎么说」也免费
  it('第 31 点：免费写「本月最好的一天，那天每部书怎么说；本月另有周末好日子的，也给最近的一个」', () => {
    expect(body).toContain('看本月最好的一天，那天每部书怎么说，也完整给你看；本月另有周末好日子的，也给最近的一个');
  });
});
