/**
 * 第九轮 修7（界面布局、离线外壳、官网介绍页）：U2 拆行、U4 离线外壳与兜底、U5 介绍页、U6 价格提示。
 * 大字号首屏（U1）、打印页数（U3）是排版结果，用 Playwright 量（scratchpad round9/fix-g7），最终以 iOS 模拟器为准。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { tidy } from '../src/ui/tidy';
import { PageBoundary } from '../src/ui/App';
import { priceLine } from '../src/domain/products';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
/** tidy 之后不断行的整块（span.alm-nw）里的字 */
const nw = (t: string) => [...render(<p>{tidy(t)}</p>).container.querySelectorAll('.alm-nw')].map((e) => e.textContent);

describe('U2：该整块的不拆（排版结果以 Playwright WebKit 逐字量行、iOS 模拟器为准）', () => {
  it('根因：按钮、折叠标题的 keep-all 不再管里面的长句（我家摘要、「点开填（…）」、冲不冲一行、日课单首页小字），不再被 overflow-wrap 硬拆出「（以姐姐为主｜）」「点开填（｜」「「｜我家」」', () => {
    expect(src('src/app.css')).toContain('.app .app-main :is(.alm-jia > summary > span, .fold-hint, .leaf-chong-top button, .pro-edition small) { word-break: normal; }');
  });
  it('「1月5日」白天没有时辰那句每个日期整块（ios17-9）', () => {
    expect(src('src/ui/PickView.tsx')).toContain('<span key={d.date} className="alm-nw">{`${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`}</span>');
  });
  it('满月框「第 1 天」「第 30 天」不拆（y1-T1）；「点这里填」句尾不单留「填」（ios17pm-4）', () => {
    expect(src('src/ui/PickView.tsx')).toContain("出生当天算第 1 天，这是第 ${event === 'bairi'"); // 整句一起过 tidy（盲审四 v22f-8）
    const { container } = render(<p>{tidy('（出生当天算第 1 天，这是第 30 天）')}</p>);
    expect([...container.querySelectorAll('span')].map((x) => x.textContent!.replace(/[\u2060\u00a0]/g, ' ').replace(/ +/g, ' ')).join('|')).toMatch(/第 1 天[\s\S]*第 30 天/);
    expect(src('src/ui/EmptyJiaHint.tsx')).toContain('<span className="alm-jia-go alm-nw">{t}</span>'); // 复审 g2-8：「点这里填」标链接色且整块不拆 // 合主线 17–19 轮：这句挪到 EmptyJiaHint（选日首屏折叠栏与表单共用）
  });
  it('「点开填（…）」走 tidy，开括号不挂行尾', () => {
    expect(src('src/ui/PickView.tsx')).toContain("<span className={hint ? 'fold-hint is-hint' : 'fold-hint'}><span>{tidy(t)}</span></span>;"); // 审图 2026-12-21：点开后标题照留
    expect(nw('知道墓碑背靠的方向？点开填（不知道可以跳过）').join('')).toMatch(/跳过）$/);
  });
});

describe('U4：离线外壳与加载失败', () => {
  it('选日子分包随外壳一起预存（只开过今日就断网也能进选日子，w5-B3 等）', () => {
    // 合并主线第十四～十六轮后：选日子分包进安装时就存的 PICK（首次安装逐个存、不拖住今日外壳），不再并入 CORE
    const config = src('vite.config.ts');
    // 离线清单必须连同页面实际依赖的 CSS 一起存，脚本预载不混入样式。
    expect(config).toContain('withStyles(today)');
    expect(config).toContain('const pickOnly = withStyles([...new Set([...pick, ...rules, ...own, ...detail, ...later])]).filter(file => !core.includes(file));');
    expect(config).toContain('item.viteMetadata?.importedCss');
    expect(config).toContain('paths(withStyles(today))'); // 2026-12-25：样式也早要，但用 preload＋as=style，不混成 modulepreload
    expect(config).toContain("link.rel = css ? 'preload' : 'modulepreload';");
    expect(src('vite.config.ts')).toContain(".replace('const PICK = [];', `const PICK = ${JSON.stringify(pickOnly)};`)");
    expect(src('public/sw.js')).toContain("c.addAll(['./', ...CORE, ...PICK])");
  });
  it('栏目渲染出错不黑屏：给「这一页没打开」和重试（v1-B1）', () => {
    const Bad = () => { throw new Error('Lazy element type must resolve to a class or function'); };
    const err = console.error;
    console.error = () => {};
    try {
      const { container } = render(<PageBoundary nav={0}><Bad /></PageBoundary>);
      expect(container.textContent).toMatch(/这一页没打开/);
      expect(container.querySelector('button')?.textContent).toBe('重试');
    } finally { console.error = err; }
  });
  it('启动兜底按设备语言出繁体（x15-B1）', () => {
    const html = src('index.html');
    expect(html).toMatch(/zh-\(hk\|tw\|mo\|hant\)/);
    expect(html).toContain('沒打開，可能是網路慢或斷了。');
    expect(html).toContain('正在載入黃曆…');
    expect(html).toContain("b.textContent = fan ? '重試' : '重试';");
  });
});

describe('U5：官网介绍页', () => {
  const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8');
  it('段尾不断行不拆 flex、grid 里的字（「搬　家入宅」「查看今｜日黄历」）', () => {
    const script = page.match(/<script>[^<]*?\(window\.keepTail\s*=[\s\S]*?<\/script>/)?.[0];
    expect(script).toBeTruthy();
    const root = document.createElement('div');
    root.innerHTML = '<p style="display:flex">查看今日黄历吧</p><p style="display:grid">查看今日黄历吧</p>' +
      '<p><span>查看今日黄历吧</span></p><p>查看择日的依据</p>';
    document.body.appendChild(root);
    try {
      const api: { keepTail?: () => void; keepTailUndo?: () => void } = {};
      const source = script!.slice(script!.indexOf('(window.keepTail'), -'</script>'.length);
      const texts = root.textContent;
      // 使用实际介绍页脚本检查样式判断及读写顺序，避免绑定局部变量名。
      const apply = new Function('window', 'document', 'getComputedStyle', source);
      apply(api, { querySelectorAll: root.querySelectorAll.bind(root), createTreeWalker: document.createTreeWalker.bind(document),
        createElement: document.createElement.bind(document) }, (el: HTMLElement) => {
        expect(root.querySelector('.kt')).toBeNull();
        return getComputedStyle(el);
      });
      expect(root.querySelector('[style] .kt')).toBeNull();
      expect(root.querySelectorAll('.kt')).toHaveLength(2);
      expect(root.querySelector('.kt .kt')).toBeNull();
      api.keepTailUndo!();
      expect(root.querySelector('.kt')).toBeNull();
      expect(root.textContent).toBe(texts);
      api.keepTail!();
      expect(root.querySelectorAll('.kt')).toHaveLength(2);
    } finally {
      root.remove();
    }
  });
  it('示例卡不再一边「上吉」一边「不宜搬家」（ios17-4；2026-12-22 旁人试看仍说最劝退，换成没有老讲究说不宜的一天）', () => {
    const move = page.slice(page.indexOf('id="move"'), page.indexOf('id="open-shop"'));
    expect(move).toContain('没有一票说忌，所以是上吉');
    expect(move).not.toMatch(/不宜|老讲究/);
  });
  it('推算免费说明和 App 同一套分法（k19-B7、D-0038 第 3 条）；讲出生年空亡（x12-RS2）', () => {
    // D-0038 第 1、3 条；第十一轮 D-0039：解梦每天 3 个梦，小六壬每天 1 次，宿曜也天天免费（和 dianji.ts 的 TOOL_FREE 同一套分法）
    // 2026-12-24 介绍页重排：这几句排成一张四行的小表，去掉标签再比；做七排期早已天天免费（dianji.ts 的 REDO_TOOLS，N26-9），页面跟着改
    const words = page.replace(/<[^>]+>/g, '');
    expect(words).toContain('解梦每天免费 3&nbsp;个梦');
    expect(words).toContain('小六壬每天免费 1&nbsp;次');
    expect(words).toContain('眼跳耳鸣占、神诞与斋日、古书论日、宿曜本命宿、做七排期、我家九宫格天天免费');
    expect(page).not.toMatch(/解梦、小六壬[^<]*每天免费 1/);
    expect(words).toContain('其余每项免费 1&nbsp;次，当天随便改');
    expect(words).not.toContain('做七排期两天内');
    expect(page).toContain('出生年的「空亡」日');
  });
});

describe('U6：价格卡', () => {
  it('锁卡写「约合」本地价；手续费那句去掉（第十轮复测 p04）', () => {
    expect(priceLine('AU')).toMatch(/约合澳元.*按美元扣款/);
    expect(priceLine(null)).not.toContain('手续费');
  });
});
