/**
 * 第五轮 N、J、M、P 区（wang 组）：官网新稿与 App 的件数、日课种类、推算、约合价一致；典籍与离线的几处修改。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { useEntitlement } from '../src/services/entitlement';
import { EVENT_GROUPS, PICK_COUNT } from '../src/domain/almanacShared';
import { DIANJI_GUIDES } from '../src/domain/dianji';
import { deEng } from '../src/domain/dianjiClean';
import { HUANGLI_PRODUCTS, approxLocal } from '../src/domain/products';
import { NEW_TYPES, KE_TYPES } from '../src/domain/pro';
import { foldSections, nextGzDay, parseMarkdown } from '../src/ui/dianji/Markdown';
import { TOOLS } from '../src/ui/dianji/DianjiView';
import { ShareButtons } from '../src/ui/ShareButtons';
import { errText } from '../src/services/api';

const site = readFileSync(resolve('../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');
const body = site.slice(site.indexOf('<body>'));

describe('官网新稿与 App 一致（N-02、N-04、N-07、N-11、N-12）', () => {
  it('件数、分类数按代码数（不写死）', () => {
    expect(PICK_COUNT).toBe(117); // 1.31.0 加裁寿衣（D-0027 第 7 条）；1.28.0 加百日宴、入殓、出殡（移柩）；1.29.0 加拾骨、立碑、安灵、修生基（D-0025 第 17 点）；1.30.0 加烧灵屋、安灵屋、附葬祖坟、修方（D-0026 第 5 条）
    const n = EVENT_GROUPS.length - 1; // 不算「常用」
    expect(body).toContain(`「选日子」里共 ${PICK_COUNT} 件事，分 ${n} 类`);
    expect(body).toContain(`<li class="wide">${PICK_COUNT} 件事，整月每天的等级一次标全；每一天都写明每部书怎么说`);
    expect(body).toContain(`<h3>${PICK_COUNT} 件事怎么数</h3>`); // 2026-12-24：问答在二级标题下，这几条小标题改三级，不跳级
    expect(body).toContain(`「选日子」里能选的事共 ${PICK_COUNT} 件，分 ${n} 类`);
    expect(body).not.toMatch(/10[46] 件/);
  });
  it('日课种类与日课单页一样多，名字都写到（D-0023 第 20 点：开业、开店合成一个）', () => {
    const kinds = NEW_TYPES.map((t) => KE_TYPES[t].label.replace(/日课$/, ''));
    // 第八轮 F18（D-0035「推荐 B」）：加丧事日课，七种
    expect(kinds).toHaveLength(7);
    // 第三轮：「丧事七种日课，」包成不拆的一块（<b>…宝宝、</b><span class="nw"><b>丧事</b>七种日课，</span>），先去掉 b、span 再找
    const li = body.replace(/<\/?(?:b|span)\b[^>]*>/g, '').match(/<li>能排(.)种日课：([^<。]+)/)!;
    expect(li[1]).toBe('七');
    for (const k of kinds) expect(li[2]).toContain(k);
    expect(body).toContain('家用版');
  });
  it('推算列出每一项（古书论年并在古书论日那一格）', () => {
    for (const t of TOOLS.filter((x) => x.id !== 'nianjing')) expect(body).toContain(`href="/huangli/app/#/tuisuan/${t.id}"><b>`);
    expect(body).toContain('<b>做七排期 ›</b>');
  });
  it('年度卡、月度卡的约合价采用 App 汇率', () => {
    const [monthly, yearly] = HUANGLI_PRODUCTS;
    const spans = [...body.matchAll(/<span data-fx="(\w+)"[^>]*>([^<]+)<\/span>/g)];
    expect(spans.map((m) => m[1])).toEqual(['CN', 'HK', 'MO', 'TW', 'SG', 'MY', 'CA', 'AU', 'GB', 'EU']);
    for (const [, r, t] of spans) {
      expect(t).toBe(approxLocal(yearly.price, r)!.replace(' / 年', '').replace('（令吉）', ''));
      // 第十轮 v5-N10：月付约合价由脚本照 data-month 补上币种；附注里逐个币种再列一遍的删了（p35-N2）
      const m = approxLocal(monthly.price, r)!.replace(/^约合\S+ (\S+) \/ 月$/, '$1');
      expect(body).toContain(`data-fx="${r}" data-month="${m}"`);
    }
    // 没有脚本时只露人民币一个
    expect(spans.filter((m) => !m[0].includes(' hidden')).map((m) => m[1])).toEqual(['CN']);
  });
  it('解梦写「当代西方」；不再写「附古书原句」「不会差一天」', () => {
    expect(body).toContain('再看现代解梦书怎么解读'); // 2026-12-16 小白通读改写
    expect(site).not.toMatch(/附古书原句|附原句|不会差一天|不会算错一天/);
    expect(body).not.toMatch(/42 天|原因都已查清/); // 创始人 2026-12-10：自言自语，删
  });
  it('「还有这些」每一格都能点', () => {
    const ul = body.slice(body.indexOf('<ul class="more">'), body.indexOf('</ul>', body.indexOf('<ul class="more">')));
    const lis = ul.match(/<li>/g)!.length;
    expect(ul.match(/<li><a href=/g)!.length).toBe(lis);
    expect(lis).toBe(16); // 第十轮 p35-N2：只列事名，装修挪到首屏按钮
  });
});

describe('典籍（J 区）', () => {
  it('J-16 整理者写给自己的话改成读书的说法', () => {
    expect(deEng('此处一律照本书所印要旨记录，未改；入软件前须与《协纪辨方书》或通书对校。')).toBe('此处一律照本书所印要旨记录，未改；用时以《协纪辨方书》或通书为准。');
    expect(deEng('### 节日日期速查（本章，供软件「节日」字段）')).toBe('### 节日日期速查（本章）');
    expect(deEng('原表错乱较多，只作资料，不宜直接作软件规则。')).toBe('原表错乱较多，只作资料。');
    expect(deEng('判定表：由合的两干推出宜／不宜')).toBe('怎么判：由合的两干推出宜／不宜');
    expect(deEng('2. **泄伤帮助四分判定表**：')).toBe('2. **泄伤帮助四分判法**：');
  });
  it('J-09 导读有丧葬', () => {
    expect(DIANJI_GUIDES.map((g) => g.label)).toContain('丧葬');
  });
  it('J-07 表格合起来很多行的篇也按节折叠', () => {
    const md = ['# 全书逐条', ...Array.from({ length: 4 }, (_, i) => `## ${i + 1}. 门\n\n| 梦 | 解 |\n|---|---|\n${Array.from({ length: 100 }, (_, j) => `| 梦${j} | 吉 |`).join('\n')}`)].join('\n\n');
    expect(foldSections(parseMarkdown(md))!.level).toBe(2);
  });
  it('J-11 干支点到下一个这样的日子', () => {
    expect(nextGzDay('丙辰', '2026-12-08')).toBe('2026-12-08'); // 当天就是
    expect(nextGzDay('丁巳', '2026-12-08')).toBe('2026-12-09');
    expect(nextGzDay('乙卯', '2026-12-08')).toBe('2027-02-05');
  });
});

describe('出错与离线（M 区）', () => {
  it('M-10 接口 400 不一律说超出范围', () => {
    expect(errText(new Error('almanac 400'), '择日')).toMatch(/^择日查不到：可能没有这一天，或超出可查范围/);
  });
  it('M-18 内容没取到时分享按钮不能按', () => {
    render(<ShareButtons disabled image={async () => null} text={() => 'x'} />);
    expect((screen.getByRole('button', { name: '分享图片' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '复制文字' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('M-17 上次是会员、这次断网查不到：先当会员（只给本机存过的结果）；联网答复同上次不清本机结果', async () => {
    localStorage.setItem('huangli.ent.last', 'member');
    localStorage.setItem('huangli.event.v2', '{"x":1}');
    const on = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Load failed'))));
    const a = renderHook(() => useEntitlement());
    await waitFor(() => expect(a.result.current.state).toBe('member'));
    on.mockReturnValue(true);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ status: 'member', signedIn: true })))));
    const b = renderHook(() => useEntitlement());
    await waitFor(() => expect(b.result.current.state).toBe('member'));
    expect(localStorage.getItem('huangli.event.v2')).toBe('{"x":1}');
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ status: 'free', signedIn: false })))));
    const c = renderHook(() => useEntitlement());
    await waitFor(() => expect(c.result.current.state).toBe('free'));
    expect(localStorage.getItem('huangli.event.v2')).toBeNull();
    vi.unstubAllGlobals();
    on.mockRestore();
  });
});
