/**
 * /api/knowledge：书目分领域、免费／会员分界、路径白名单、全文检索。读真实 docs/。
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { handleKnowledgeRequest, resetKnowledgeIndex, suggestCandidates, type KnowledgeFiles } from '../server/knowledge';
import { aboutShort, DIANJI_GUIDES, SEARCH_PAGE, guideLinks, type DianjiIndex, type DianjiSearch } from '../src/domain/dianji';
import { foldSections, parseMarkdown } from '../src/ui/dianji/Markdown';
import { BOOK, deEng } from '../src/domain/dianjiClean';

describe('第四轮 J-02 J-10：知识稿工程腔与校字记录只在显示时改', () => {
  it('可推算、输入输出、阈值、不可复现、原印', () => {
    expect(deEng('判定：输入 印旺度、财星有无气 → 输出 用法')).toBe('判定：由印旺度、财星有无气推出用法');
    expect(deEng('可推算步骤：')).toBe('推法：');
    expect(deEng('**任氏**（判定步骤，可推算）：')).toBe('**任氏**（判定步骤）：');
    expect(deEng('日干旺衰评分阈值')).toBe('日干旺衰评分界限');
    expect(deEng('流月卦 1 例不可复现')).toBe('流月卦有 1 例按书中数字推不出同样结果');
    expect(deEng(' 项（原印「颈」?） ')).toBe(' 项 ');
    expect(deEng('原印「丁壬水运」，当作「丁壬木运」')).toBe('原书印作「丁壬水运」，当作「丁壬木运」');
    expect(deEng('不依赖直接感官输入，而幻觉')).toBe('不依赖直接感官输入，而幻觉'); // 《解梦大全》正文不动
  });
});

const root = path.resolve('../../docs');
const files: KnowledgeFiles = {
  async list() {
    const out: { path: string; size: number }[] = [];
    const walk = async (rel: string) => {
      for (const e of await readdir(path.join(root, rel), { withFileTypes: true })) {
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) await walk(r);
        else out.push({ path: r, size: (await stat(path.join(root, r))).size });
      }
    };
    for (const d of ['knowledge', 'dianji', 'sources/data']) await walk(d);
    out.push({ path: 'sources/BOOKS.md', size: 1 });
    return out;
  },
  read: (p) => readFile(path.join(root, p), 'utf8'),
};
const call = (p: string, member: boolean | null) =>
  handleKnowledgeRequest(
    { method: 'GET', path: p.split('?')[0], params: new URLSearchParams(p.split('?')[1] ?? ''), authorization: member === null ? null : 'Bearer x' },
    { files, supabaseUrl: '', supabaseAnonKey: '', ...(member === null ? {} : { member: async () => member }) },
  );

describe('/api/knowledge', () => {
  beforeAll(() => resetKnowledgeIndex());

  it('检索带 no=：那几部一处也不数（App 首版不列梦书）', async () => {
    const by = async (no: string) => (await call(`/api/knowledge/search?q=${encodeURIComponent('梦见')}${no}`, true)).body as DianjiSearch;
    const all = await by(''), cut = await by('&no=B097,B102,B086,B101');
    expect(all.books.map((b) => b.id)).toContain('B097');
    expect(cut.total).toBeLessThan(all.total);
    expect(cut.books.filter((b) => ['B097', 'B102', 'B086', 'B101'].includes(b.id))).toEqual([]);
  }, 60_000);

  it('书目免费：六壬有 B044、B045；奇门 B046 只列要义正文，不列脚本、数据、盘点', async () => {
    const a = await call('/api/knowledge/index', null);
    expect(a.status).toBe(200);
    const idx = a.body as DianjiIndex;
    // 书单简介收在整句或顿号，不截在半句；括号成对
    for (const b of idx.fields.flatMap((f) => f.books)) {
      const x = aboutShort(b.about);
      expect(x, b.id).toMatch(/[^，、；。]。$/);
      expect(x.length, b.id).toBeLessThan(80);
      for (const [l, r] of ['（）', '「」', '《》']) expect(x.split(l).length, x).toBe(x.split(r).length);
    }
    const liuren = idx.fields.find((f) => f.id === 'liuren')!;
    expect(liuren.books.map((b) => b.id)).toEqual(expect.arrayContaining(['B044', 'B045']));
    const b046 = idx.fields.find((f) => f.id === 'qimen')!.books.find((b) => b.id === 'B046')!;
    expect(b046.title).toBe('《奇门遁甲统宗》');
    expect(b046.docs.map((d) => d.path)).toContain('knowledge/qimen/B046-奇门遁甲统宗.md');
    expect(b046.docs.every((d) => d.path.endsWith('.md'))).toBe(true);
    expect(idx.fields.find((f) => f.id === 'yunqi')!.books.map((b) => b.id)).toContain('B051');
    expect(idx.docCount).toBeGreaterThan(90);
  });

  it('篇名不带整理代号、拉丁字母和阿拉伯数字（2026-12-16「典籍里怎么有这些数字字母」：04a、j1j5、q7、s1）', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const titles = idx.fields.flatMap((f) => f.books.flatMap((b) => b.docs.map((d) => `${b.id} ${d.title}`)));
    expect(titles.filter((t) => /[A-Za-z0-9]/.test(t.slice(5)))).toEqual([]);
    for (const b of idx.fields.flatMap((f) => f.books)) expect(new Set(b.docs.map((d) => d.title)).size, b.id).toBe(b.docs.length);
    expect(titles).toContain('B051 卷七');
    expect(titles).toContain('B014 卷五 床灶命课');
  });

  // 创始人 2026-12-06：给读者看的只能是书本身的内容。整理过程、覆盖范围、页码核对、和本 App 的对照、文件名、分篇代号、
  // 审定标记、规则集版本都不能显示。逐本逐篇扫描全部渲染文本。
  const FORBIDDEN = new RegExp(
    [
      'AI', 'Claude', '己语', '己語', '【提示】', '產品', '审定', '录入', '整理', '覆盖', '逐页', '逐条', '逐段', '逐格', '分篇', '盘点', '候选', '现行入口', '(?:各|祭祀|类)入口', '现行', '本表为准',
      '卷界', '版心', '页码', '书页', '核对', '校勘', '校对', '存疑', '待核', '待补', '台账', '创始人', '交付', '脚本', '底本', '录文',
      'sha256', 'Desktop', 'docs/', 'lunar', 'javascript', 'JSON', 'App', '\.json', '\.md\b', '\bB\d{3}\b', '\bp\d{3}\b',
      '\bpart\d', '\bv\d+[a-z]?-', '@\d+\.\d+\.\d+', '[A-Za-z]{4,}',
    ].join('|'),
  );
  // 第二轮 AI 用户试用：编辑记号、更正与录入记录、扫描与实现说明、稿次代号、删页码留下的残句、开发表。
  // 合法用法极少，列在 DRAFT_OK 里（如风水书的「孤曜仙宫」不是「曜仙」）。
  const DRAFT_WORDS =
    /\[\?\]|[（(]\?[）)]|【j\d|\bj\d{2}[a-z]|更正表|注译者|知识点|遗漏的知识|分段稿|分叉稿|稿次|\d{2}\s*稿|图核|图确认|缺扫|扫描|文本层|未实现|外部数据|需外部|输[入出][：:]|推算校验|机读|KX|象辞要点|建议改|仓库笔记|符合率|写成算法|[（(][^）)]*详录|下半页|卷[〇一二三四五六七八九十]+完|十三（略）|在\s+顶|跨\s+；|论梦\s*\d|曜仙|读书笔记\s*\d|\|\s*实现\s*\|/;
  // 第三轮试用（u4 J-03、n3、u1、n1）：发布前拦截的草稿词。繁简两种写法都列（页面会转繁）
  const DRAFT_WORDS3 =
    /校[验驗]|人工[复複][核覈]|需定[阈閾]值|[阈閾]值\s*T\d|pdf|上框|下框|名衔|名銜|\[\?|\?\]|⚑|看来是照抄|R-形|首行表[头頭]|字缺[）)]|原印"|问卦可用|对问卦|无从核定|已看过|编者注|^\|\s*\d{4}(?:[–-]\d{4})?\s*\|\s*象辞|在问卦•黄历里用在哪里/i;
  const DRAFT_OK = /孤曜仙宫/;
  const draftHits = (where: string, text: string) =>
    text.split('\n').flatMap((l, i, all) => {
      // 段落、列表的最后一句以「；」收尾，像没写完（J-04）
      const half = /；$/.test(l) && !l.trim().startsWith('|') && !(all[i + 1] ?? '').trim();
      const bad = half || DRAFT_WORDS.test(l.replace(DRAFT_OK, '')) || DRAFT_WORDS3.test(l.trim()) || (l.match(/\*\*/g) ?? []).length % 2 === 1;
      return bad ? [`${where}:${i + 1}: ${l.slice(0, 80)}`] : [];
    });
  it('书目与每篇全文都不含内部语句', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const shown = JSON.stringify(idx.fields.map((f) => f.books.map((b) => [b.title, b.author, b.era, b.about, b.method, b.toc, b.docs.map((d) => d.title)]))).replace('The Dream Encyclopedia', ''); // 《解梦大全》原书名（第三轮 m5）
    const sm = shown.match(FORBIDDEN);
    expect(sm ? shown.slice(Math.max(0, sm.index! - 40), sm.index! + 20) : null).toBeNull();
    const bad: string[] = [];
    const drafts = draftHits('书目', idx.fields.flatMap((f) => f.books.flatMap((b) => [...b.toc, ...b.docs.map((d) => d.title)])).join('\n'));
    for (const f of idx.fields)
      for (const b of f.books)
        for (const d of b.docs) {
          const text = ((await call(`/api/knowledge/doc?p=${encodeURIComponent(d.path)}`, true)).body as { text: string }).text;
          // 只查显示出来的文字（链接地址不显示）；书里自己的话（「须再三审定」「路空白虎」）先遮掉，和清理时用同一份；《宝宝起名实用宝典》第三章的例子就是英文名
          const visible = text.replace(/\]\([^)]*\)/g, ']').replace(BOOK, '').replace(/\/B102-/.test(d.path) ? /候[选選]|待补(?:首卷|为|者)|覆[盖蓋]|〔[^〕]*\?〕/g : /整理个人经验|业主或创始人/g, '').replace(/\/B094\/03-/.test(d.path) ? /[A-Z][a-z]{3,}/g : /$^/, '');
          const m = visible.match(FORBIDDEN);
          if (m) bad.push(`${d.path}: ${visible.slice(Math.max(0, m.index! - 30), m.index! + 30)}`);
          drafts.push(...draftHits(d.path, visible));
        }
    expect(bad.slice(0, 10)).toEqual([]);
    // 命中就列出文件与行号
    expect(drafts.slice(0, 20)).toEqual([]);
    const dream = ((await call('/api/knowledge/dream', true)).body as { symbols: { name: string; text: string }[] }).symbols;
    expect(draftHits('解梦', dream.map((x) => `${x.name}：${x.text}`).join('\n'))).toEqual([]);
  }); // 用全局 testTimeout（180 秒）：全文扫描单跑约 13 秒，整套并行时会过 60 秒

  it('全文、检索要会员；未登录 401，免费 403；工具数据免费试用开放', async () => {
    expect((await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', null)).status).toBe(401);
    expect((await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', false)).status).toBe(403);
    const ok = await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', true);
    expect(ok.status).toBe(200);
    expect((ok.body as { text: string }).text).toContain('九宗门');
    // D-0021 第 26 点：推算每项免费试 1 次（本机计次），工具数据对所有人开放
    for (const who of [null, false, true]) expect((await call('/api/knowledge/data?p=sources/data/B080-hehun.json', who)).status).toBe(200);
  });

  // 第二轮试用（u4、n3、n4）：每本书第一篇（白话讲解）免费试读；第二篇起仍锁；检索只给免费篇目里的。第一篇由服务器按书目判定
  it('免费试读：每本第一篇免费，第二篇仍锁，检索只给免费篇目', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const books = idx.fields.flatMap((f) => f.books);
    for (const b of books) expect(b.docs[0].path).toBe(`dianji/${b.id}.md`);
    for (const who of [null, false]) {
      const first = await call(`/api/knowledge/doc?p=${encodeURIComponent('dianji/B044.md')}`, who);
      expect(first.status).toBe(200);
      expect((first.body as { text: string }).text.length).toBeGreaterThan(1000);
      expect((await call(`/api/knowledge/doc?p=${encodeURIComponent('dianji/B007-表.md')}`, who)).status).toBe(who === null ? 401 : 403);
      // 第十一轮 N31-1：检索人人能用，只给免费篇目里的，其余只报几处
      const s = (await call(`/api/knowledge/search?q=${encodeURIComponent('嫁娶')}`, who)).body as DianjiSearch;
      expect(s.total).toBeGreaterThan(0);
      expect(s.hits.every((h) => /^dianji\/B\d{3}\.md$/.test(h.path))).toBe(true);
      expect(s.locked).toBeGreaterThan(0);
      expect((await call('/api/knowledge/dream', who)).status).toBe(200); // 解梦免费试 1 次（D-0021 第 26 点）
    }
  });

  it('锁着的篇目：免费的只给开头一小段，拿不到全文；检索一条只给搜到的那句前后', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    for (const id of ['B102', 'B051', 'B013']) {
      const p = idx.fields.flatMap((f) => f.books).find((b) => b.id === id)!.docs[1].path, q = encodeURIComponent(p);
      expect((await call(`/api/knowledge/doc?p=${q}`, false)).status).toBe(403);
      const head = (await call(`/api/knowledge/head?p=${q}`, null)).body as { text: string }, full = (await call(`/api/knowledge/doc?p=${q}`, true)).body as { text: string };
      expect(head.text.length).toBeGreaterThan(40);
      expect(head.text.length).toBeLessThanOrEqual(150);
      expect(full.text.length).toBeGreaterThan(head.text.length * 10);
    }
    expect((await call('/api/knowledge/head?p=sources%2FBOOKS.md', true)).status).toBe(404);
    const found = (await call('/api/knowledge/search?q=' + encodeURIComponent('太岁'), true)).body as DianjiSearch;
    expect(found.hits.every((h) => h.text.length <= 60 && /太[岁歲]/.test(h.text))).toBe(true);
  });
  it('全部锁着的篇目：开头几行都从本篇正文起，不是上一篇的尾巴，也不是体例、目录、记号', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex, bad: string[] = [];
    const paths = idx.fields.flatMap((f) => f.books).flatMap((b) => b.docs.slice(1).map((d) => d.path));
    expect(paths.length).toBeGreaterThan(300);
    for (const p of paths) {
      const { text } = (await call(`/api/knowledge/head?p=${encodeURIComponent(p)}`, null)).body as { text: string }, first = text.split('\n')[0].replace(/\*\*/g, '');
      if (text.length < 40 || text.length > 150 || /上一[章篇]|前一篇|上一分段/.test(first) || /^(?:上段|约定|月序约定|宫名约定|记号|体例|范围|[^：。]{0,4}(?:目录|细目)：|题[：:「]|原书文字|财团法人|「?版權|与前|本卷 ?\d+ ?条|读毕|另往前看)/.test(first)) bad.push(`${p} ${first.slice(0, 40)}`);
    }
    expect(bad).toEqual([]);
    const zeji = paths.find((p) => /择吉术-2-/.test(p))!;
    expect(((await call(`/api/knowledge/head?p=${encodeURIComponent(zeji)}`, null)).body as { text: string }).text).toMatch(/^奇门遁甲占法的最后五项/);
  });
  it('查梦的（N31-1、N31-2）：梦书排前面，搜不到的给古书的说法；会员照旧不带「另外几处」', async () => {
    const find = async (q: string, who: boolean | null) => (await call(`/api/knowledge/search?q=${encodeURIComponent(q)}`, who)).body as DianjiSearch;
    expect((await find('梦', null)).hits[0].path).toBe('dianji/B097.md');
    expect((await find('梦见夫妻', false)).hits[0].path).toBe('dianji/B097.md');
    const none = await find('梦见前男友', null);
    expect([none.total, none.suggest]).toEqual([0, ['梦见夫妻']]);
    expect((await find('梦', true)).locked).toBeUndefined();
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    expect(idx.fields.find((f) => f.id === 'minsu')!.books[0].id).toBe('B097');
  });

  it('导读与门类：选篇都在书目里，且白话讲解里有那一节；《四民月令》《地母经》归岁时·年景', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const g = guideLinks(idx);
    expect(g.map((x) => x.picks.length)).toEqual(DIANJI_GUIDES.map((x) => x.picks.length));
    for (const p of DIANJI_GUIDES.flatMap((x) => x.picks)) {
      const text = ((await call(`/api/knowledge/doc?p=${encodeURIComponent(`dianji/${p.book}${p.doc ?? ''}.md`)}`, !!p.doc)).body as { text: string }).text;
      const heads = parseMarkdown(text).flatMap((b) => (b.t === 'h' && b.level <= 3 ? [b.text.replace(/[*`_]/g, '').trim()] : []));
      expect(heads, `${p.book} ${p.section}`).toContain(p.section);
    }
    expect(idx.fields.find((f) => f.id === 'suishi')!.books.map((b) => b.id)).toEqual(['B020', 'B064']);
    expect(idx.fields.find((f) => f.id === 'minsu')!.books.map((b) => b.id)).not.toContain('B020');
    // 第三轮 n1：《地母经》不归「民俗·解梦」
    expect(idx.fields.find((f) => f.id === 'minsu')!.books.map((b) => b.id)).not.toContain('B064');
    // 门类跳转按书目里的门类生成，每个门类都有书
    expect(idx.fields.every((f) => f.books.length > 0)).toBe(true);
  });

  it('检索 0 处给建议：近义、别名、少一个词；建议都查得到', async () => {
    expect(suggestCandidates(['结婚'])).toEqual(expect.arrayContaining(['嫁娶']));
    expect(suggestCandidates(['嫁娶', '霓虹灯'])).toEqual(expect.arrayContaining(['嫁娶', '霓虹灯']));
    expect(suggestCandidates(['开业吉日'])).toEqual(expect.arrayContaining(['开市吉日', '开业', '吉日']));
    // 第三轮：粤语、现代说法、英文都给得出古书用词；不截英文、不只调换次序
    expect(suggestCandidates(['搬屋'])).toEqual(expect.arrayContaining(['入宅', '移徙']));
    expect(suggestCandidates(['正月开市'])).toContain('正月 开市');
    expect(suggestCandidates(['Wedding'])).toEqual(['嫁娶']);
    expect(suggestCandidates(['提车'])).toEqual(expect.arrayContaining(['交易']));
    expect(suggestCandidates(['入宅', '先后']).every((x) => x.replace(/\s/g, '') !== '先后入宅')).toBe(true);
    const zy = await find(`q=${encodeURIComponent('正月開市')}`);
    expect(zy.total === 0 ? zy.suggest : ['有结果']).not.toEqual([]);
    const r = await find(`q=${encodeURIComponent('嫁娶 霓虹灯')}`);
    expect(r.total).toBe(0);
    expect(r.suggest).toEqual(['嫁娶']);
    const hit = await find(`q=${encodeURIComponent('嫁娶')}`);
    expect(hit.suggest).toBeUndefined();
  }); // 用全局 testTimeout（180 秒）：全文扫描单跑约 13 秒，整套并行时会过 60 秒

  it('第三轮典籍：协纪篇名不重复、滴天髓算法节撤下、六壬段号与校记旗标清掉、地母经标原文', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const b007 = idx.fields.flatMap((f) => f.books).find((b) => b.id === 'B007')!.docs.map((d) => d.title);
    expect(b007).toEqual(expect.arrayContaining(['卷首与卷一（上） 本原一', '卷七至卷八（上） 义例五', '年表详注（甲子至癸酉）', '卷十四至十九 年表（六十年）'])); // 第四轮 J-12：卷十四只出现一次
    expect(b007.filter((t: string) => t.includes('卷十四')).length).toBe(1);
    expect(new Set(b007).size).toBe(b007.length);
    const doc = async (p: string) => ((await call(`/api/knowledge/doc?p=${encodeURIComponent(p)}`, true)).body as { text: string }).text;
    const b087 = await doc('knowledge/bazi/B087-滴天髓.md');
    expect(b087).not.toMatch(/第 1 步|取用神算法|输入|输出|复核/);
    expect(await doc('knowledge/liuren/B045/07-课经集一-元首至繁昌.md')).not.toMatch(/（\d{4}）/);
    const b007j9 = await doc('knowledge/zeri/B007/09-卷九-立成.md');
    expect(b007j9).toContain('乙丑、庚戌这一行，冬至的乙印作「坎」，应为离');
    expect(b007j9).not.toContain('⚑');
    expect(await doc('dianji/B064.md')).toContain('## 六十甲子年歌（原文）');
  });

  it('只认书目里的文件', async () => {
    expect((await call('/api/knowledge/doc?p=../apps/huangli/.env', true)).status).toBe(404);
    expect((await call('/api/knowledge/doc?p=knowledge/../../CLAUDE.md', true)).status).toBe(404);
    expect((await call('/api/knowledge/data?p=knowledge/liuren/B044-大六壬指南.md', true)).status).toBe(404);
    expect((await call('/api/knowledge/doc?p=sources/books/B046.md', true)).status).toBe(404);
  });

  it('检索：多词同行命中，带标题与行号', async () => {
    const r = (await call(`/api/knowledge/search?q=${encodeURIComponent('涉害 孟')}`, true)).body as DianjiSearch;
    expect(r.total).toBeGreaterThan(3);
    const h = r.hits.find((x) => x.path.includes('B044'))!;
    expect(h.heading).toBeTruthy();
    expect(h.line).toBeGreaterThan(1);
    expect(h.text).toContain('涉害');
    expect(r.offset).toBe(0);
    expect(r.forms).toContain('涉害');
  });

  const find = async (qs: string) => (await call(`/api/knowledge/search?${qs}`, true)).body as DianjiSearch;
  it('从词里截两个字的不当建议（「阿凡达」不提「阿凡」）', async () => {
    const r = (await call('/api/knowledge/search?q=' + encodeURIComponent('阿凡达'), true)).body as DianjiSearch;
    expect(r.total).toBe(0);
    expect(r.suggest ?? []).not.toContain('阿凡');
  });
  it('检索繁简通查：搜「開市」与「开市」结果一样', async () => {
    const jian = await find(`q=${encodeURIComponent('开市')}`);
    const fan = await find(`q=${encodeURIComponent('開市')}`);
    expect(jian.total).toBeGreaterThan(0);
    expect(fan.total).toBe(jian.total);
    expect(fan.forms).toContain('开市');
  });

  it('第五轮 J-14：搜的不是诅咒一类的词，就不列诅咒、厌胜的段落', async () => {
    const qq = await find(`q=${encodeURIComponent('七七')}`);
    expect(qq.total).toBeGreaterThan(0);
    expect(qq.hits.some((h) => /使对方|针扎/.test(h.text))).toBe(false);
    expect((await find(`q=${encodeURIComponent('针扎')}`)).total).toBeGreaterThan(0);
  });

  it('检索翻页、按书按门类筛选；筛选框的计数不随筛选变', async () => {
    const q = `q=${encodeURIComponent('吉')}`;
    const p1 = await find(q);
    expect(p1.total).toBeGreaterThan(600);
    expect(SEARCH_PAGE).toBe(20);
    expect(p1.hits).toHaveLength(SEARCH_PAGE);
    const p2 = await find(`${q}&o=${SEARCH_PAGE}`);
    expect(p2.offset).toBe(SEARCH_PAGE);
    expect(p2.total).toBe(p1.total);
    expect(p2.hits[0]).not.toEqual(p1.hits[0]);
    expect(p1.books.reduce((n, b) => n + b.n, 0)).toBe(p1.total);
    const one = p1.books[1];
    const byBook = await find(`${q}&b=${one.id}`);
    expect(byBook.total).toBe(one.n);
    expect(byBook.hits.every((h) => h.book === one.title)).toBe(true);
    expect(byBook.books).toEqual(p1.books);
    const byField = await find(`${q}&f=${one.field}`);
    expect(byField.total).toBe(p1.books.filter((b) => b.field === one.field).reduce((n, b) => n + b.n, 0));
  }); // 用全局 testTimeout（180 秒）：全文扫描单跑约 13 秒，整套并行时会过 60 秒

  it('分段笔记按内容取篇名（《滴天髓》类分段不再叫「读书笔记」）', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const titles = idx.fields.flatMap((f) => f.books.flatMap((b) => b.docs.map((d) => d.title)));
    expect(titles).toContain('通神论（上） 天道至官杀'); // 2026-12-16 逐篇人工起名
    // 第二轮试用：「读书笔记 N」像内部标签，一个都不留；取不到章节名时用一级标题括注
    expect(titles.filter((t) => /^读书笔记|^第 ?\S+ ?部分$/.test(t))).toEqual([]);
    expect(titles).toContain('第六章 起名最新汉字库'); // 2026-12-16：篇名数字写中文
    expect(titles.filter((t) => /^\d{3,}/.test(t))).toEqual([]); // 《造命宗镜集》分篇不再以段号开头
  });

  it('《八字合婚》纳音表（表头空）照常成表；原书「城墙土」旁注通行写法', async () => {
    const text = ((await call(`/api/knowledge/doc?p=${encodeURIComponent('dianji/B080.md')}`, true)).body as { text: string }).text;
    const table = parseMarkdown(text).find((b) => b.t === 'table' && JSON.stringify(b).includes('海中金'));
    expect(table).toBeTruthy();
    expect(JSON.stringify(table)).toContain('城墙土（通行作城头土）');
  });
});

describe('典籍长篇按节折叠（第三轮 J-26）', () => {
  it('协纪导读按「##」分节，内容一段不少；短篇不折', async () => {
    const blocks = parseMarkdown(await readFile(path.join(root, 'dianji/B007.md'), 'utf8'));
    const f = foldSections(blocks)!;
    expect(f.level).toBe(2);
    const secs = blocks.filter((_, i) => f.owner[i] === i);
    expect(secs.length).toBe(24);
    expect(secs.every((b) => b.t === 'h' && b.level === 2)).toBe(true);
    // 总标题不属于任何节；每一段都归到某一节或照常显示，没有丢的
    expect(f.owner[0]).toBe(-1);
    expect(f.owner).toHaveLength(blocks.length);
    expect(f.owner.every((o, i) => o <= i)).toBe(true);
    const short = parseMarkdown('# 题\n\n## 一\n\n甲\n\n## 二\n\n乙\n\n## 三\n\n丙');
    expect(foldSections(short)).toBeNull();
    expect(foldSections(short, 3)!.owner).toEqual([-1, 1, 1, 3, 3, 5, 5]);
  });
});

test('分篇按卷次排：卷首、卷一…卷七、上下篇、又某卷；没有卷次（第几章）不算', async () => {
  const { cnInt, volKey } = await import('../server/knowledge');
  expect([cnInt('二十一'), cnInt('一百一十三'), cnInt('十'), cnInt('七')]).toEqual([21, 113, 10, 7]);
  expect(volKey('第一章 阴阳五行')).toBe(Infinity);
  expect(volKey('康熙本卷七 奇门')).toBeGreaterThan(volKey('康熙本卷一 天文历法'));
  expect(volKey('卷二十（下） 五常政大论')).toBeGreaterThan(volKey('卷二十（上） 气交变大论'));
  expect(volKey('卷五下 少小嬰孺方下')).toBeGreaterThan(volKey('卷五上 少小嬰孺方上'));
  expect(volKey('康熙本又六卷 未来流年')).toBeGreaterThan(volKey('卷二十（下） 五常政大论'));
  expect(volKey('康熙本卷首 序凡例目录')).toBe(0);
  expect(volKey('康熙本又四卷 雷霆曜气')).toBeLessThan(volKey('康熙本又六卷 未来流年'));
  expect(volKey('下卷（上） 候气')).toBeLessThan(volKey('下卷（下） 合婚'));
  expect(volKey('补录（一） 上册')).toBeLessThan(volKey('补录（三） 下册'));
  expect(volKey('第八章 名著人物')).toBe(Infinity); // 按章分篇的书照页码先后
});
