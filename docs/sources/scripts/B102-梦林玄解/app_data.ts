/**
 * 《梦林玄解》（B102）→ App 解梦用的数据 docs/sources/data/B102-menglin-jiemeng.json。
 * 输入：build.py 生成的 data/B102-menglin.json（全部条目，繁体原文）与 books/B102/bh/vNN.jsonl（白话、检索词、梦例白话）。
 * 原文转简体用 App 自己的 toJian（src/domain/fanti.ts），与页面繁简切换同一张字表。
 * 用法（在 apps/huangli 下）：npx vite-node --root ../.. ../../docs/sources/scripts/B102-梦林玄解/app_data.ts
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toJian } from '../../../../apps/huangli/src/domain/fanti';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const data = path.join(root, 'docs/sources/data');
type Part = [string, string];
interface Raw { id: string; ji: string; juan: string; bu: string; lei: string; title: string; deng: string; parts: Part[]; pages: string[] }
interface Bh { id: string; jx: string; bh: string; keys: string[]; li: string[] }

const raw: Raw[] = JSON.parse(readFileSync(path.join(data, 'B102-menglin.json'), 'utf8')).entries;
const bhDir = path.join(root, 'docs/sources/books/B102/bh');
const bh = new Map<string, Bh>();
for (const f of readdirSync(bhDir).filter((x) => /^v\d\d\.jsonl$/.test(x)))
  for (const line of readFileSync(path.join(bhDir, f), 'utf8').split('\n').filter((l) => l.trim())) {
    const b = JSON.parse(line) as Bh;
    bh.set(b.id, b);
  }

// 推读字〔X?〕在 App 上照推读显示；认不出的〔?〕显示 □；圈点 ○ 不显示
const J = (s: string) =>
  toJian(s.replace(/〔\?+〕/g, '□').replace(/〔([^〕]*?)\?*〕/g, '$1').replace(/[?？○]/g, ''));
const juanOf = (j: string) => j.replace(/^夢林玄解/, '').replace(/^卷之/, '卷');
const at = (e: Raw) => J([juanOf(e.juan), e.bu.replace(/[一二三四五六七八九十]+$/, ''), e.lei].filter(Boolean).join(' '));
const JX = new Set(['吉', '凶', '平', '看情形']);
const missing: string[] = [];
const need = (e: Raw) => {
  const b = bh.get(e.id);
  if (!b || !b.bh) missing.push(e.id);
  return b;
};

const GANDE = /卷之二十[五六]$/; // 甘德图两卷按时节分表，另行处理
// 梦占：有占语、解说或梦例的梦象条目（只附梦例的也收：原文就是那则梦例）。
// 卷二十五、二十六甘德图按季节、日干支分表，只有题与等语，不进按梦象查（典籍里照录）。
const entries = raw
  .filter((e) => e.ji === '夢占' && !GANDE.test(e.juan) && e.parts.some(([t]) => t === '占' || t === '解' || t === '例'))
  .map((e) => {
    const b = need(e);
    const li = e.parts.filter(([t]) => t === '例').map(([, s], i) => ({ y: J(s), bh: b?.li?.[i] ?? '' }));
    return {
      id: e.id,
      t: J(e.title),
      g: J(e.deng),
      jx: JX.has(b?.jx ?? '') ? b!.jx : '看情形',
      y: e.parts.filter(([t]) => t === '解' || t === '占' || t === '注').map(([t, s]) => [t, J(s)]),
      bh: b?.bh ?? '',
      k: b?.keys ?? [],
      li,
      at: at(e),
    };
  });

// 梦徵：历代梦例（题下小注是朝代）
const zheng = raw
  .filter((e) => e.ji === '夢徵' && e.parts.some(([t]) => t === '例'))
  .map((e) => {
    const b = need(e);
    return {
      id: e.id,
      t: J(e.title),
      ch: J(e.parts.find(([t]) => t === '注')?.[1] ?? ''),
      y: e.parts.filter(([t]) => t === '例').map(([, s]) => J(s)).join(''),
      bh: b?.bh ?? '',
      k: b?.keys ?? [],
      at: at(e),
    };
  });

// 梦禳（化解法）与梦原（哪些梦可占）：按篇名挑，原文照录
// shortcut: 篇名表是读完卷二十七至二十九后人工挑的；新增篇目要在这里补
// 化解：先放卷二十七「感梦修省说」与卷首「敬肆有端」（书里最根本的化解是修省），再按好做的程度排卷二十八各法；虎枕法要用虎骨等物，不放进 App（典籍频道照录）
const RANG = [
  'v26p003-1', // 感夢修省說：惡夢不勝善行，脩德為禳
  'v01p083-1', // 敬肆有端：夢妖而戒懼者，禍轉為福
  'v26p002-1', // 舍萌贈夢說：周禮送惡夢
  'v27p040-1', // 大道真君解夢青童口訣：醒后翻枕默咒、咽津叩齿
  'v27p004-1', // 太素真人辟惡夢法：捻人中、叩齿、默咒
  'v27p039-1', // 北帝咒
  'v27p036-2', // 主夜神咒
  'v27p002-1', // 寢室臥咒：临睡抚心叩齿默念
  'v27p003-1', // 臨臥諸忌：睡相、朝向、夜有所梦旦勿轻告人
  'v27p043-1', // 丹砂治惡夢
  'v27p044-1', // 麝枕
  'v27p007-1', // 思三台厭惡夢咒
  'v27p019-1', // 太上老君禳惡夢符咒
  'v27p032-1', // 絕三尸符咒
];
// 准不准：卷首占繇（哪些梦不占、占了不验）与卷二十九梦原（梦从哪里来、分几种）
const ZHUN = [
  'v01p085-1', // 夢有不占占有不驗
  'v01p086-2', // 怪異無占尋常有驗
  'v01p087-1', // 仙神靈秘未可妄占
  'v01p086-1', // 夢無晝夜必有吉凶
  'v01p081-2', // 邪正有分
  'v01p082-1', // 吉凶有槩
  'v01p083-2', // 夢變
  'v01p084-1', // 夢寄
  'v01p081-1', // 貴賤有別
  'v27p073-1', // 王潛夫十夢
  'v27p060-1', // 周禮六夢
  'v27p063-1', // 列子六候
  'v27p058-1', // 靈樞經
  'v27p057-1', // 素問
];
/**
 * 「这个梦准不准」自查：每一问都出自书里原话（say 是白话，quote 必须逐字出现在该条里，下面会校验）。
 * kind：no＝书里说不占；body＝身体引起的梦；yes＝书里说可占；shen＝书里说最值得记下、等后来应验。
 */
const CHECK: { q: string; kind: 'no' | 'body' | 'yes' | 'shen'; say: string; src: [string, string][] }[] = [
  { q: '刚躺下、心还没静下来就做了这个梦', kind: 'no', say: '心神还没定就做的梦，书里说不占。', src: [['v01p085-1', '神未定而夢者不占']] },
  { q: '这几天一直惦着、担心这件事，夜里就梦到了', kind: 'no', say: '白天想什么、夜里梦什么，书里叫「想梦」，说它忽吉忽凶，好坏都信不得；胡思乱想引起的梦，不占。', src: [['v01p085-1', '妄慮而夢者不占'], ['v27p073-1', '晝有所思，夜夢其事，乍吉乍凶，善惡不信，謂之想']] },
  { q: '睡前太饿或太饱，或者身上正不舒服', kind: 'body', say: '饿了梦见拿东西，饱了梦见给人东西；身上哪里虚、哪里盛，就做相应的梦。书里把这类归为身体引起的梦，身子调好了自然就不做了。', src: [['v27p063-1', '甚飽則夢與，甚飢則夢取'], ['v27p058-1', '凡此十二盛者，至而寫之立已']] },
  { q: '半夜被吓醒，梦没做完', kind: 'no', say: '睡梦中受惊、梦没做完的，书里说不占。', src: [['v01p085-1', '夢未竟者不占']] },
  { q: '醒来只记得一半，前后接不上', kind: 'no', say: '梦本有头有尾，醒来却忘了一半的，书里说不占；说不全的梦占了不准，是做梦人的缘故，不怪占的人。', src: [['v01p085-1', '夢有終始而覺佚其半者不占'], ['v01p083-2', '倘夢者不能詳其前後，述其始終，故占有不中，非占者過，夢者過也']] },
  { q: '醒来自己就明白这是个不好的兆头', kind: 'no', say: '醒来心里已经知道是凶兆的，书里说不必再去强占。', src: [['v01p085-1', '寤知凶阨者不占']] },
  { q: '梦里的事荒唐离奇，怎么想都不合情理', kind: 'no', say: '再怎么吓人，只要事情本身荒唐，书里说经上没有占法，硬占也不灵。', src: [['v01p086-2', '經固無占，強占不驗']] },
  { q: '梦很平常，可正好跟眼下要办的事有关', kind: 'yes', say: '平平常常的梦，细究来由、看准时势，跟眼前的事有关联的，书里说照类推断也会应验，不能忽略。', src: [['v01p086-2', '經縱無文，比類而推，則亦有驗，不可忽也']] },
  { q: '白天打盹时做的梦', kind: 'yes', say: '书里说梦不分白天黑夜，白天做的一样看。', src: [['v01p086-1', '必無分於晝夜']] },
  { q: '梦里有神明或过世的人，清清楚楚告诉你名字、数字或字', kind: 'shen', say: '书里说寻常的梦不必占，只有诚心所感、神灵告知的才真值得占；但这类梦往往只露一点，连会占的人也不该乱断，先把前后经过记下来，慢慢等后来的事印证。', src: [['v01p087-1', '凡泛常之夢不必用占，惟精誠所感、神靈所告者，方為可占'], ['v01p087-1', '姑識始末，徐以待之']] },
];
const plain = (e: Raw) => e.parts.map(([, s]) => s).join('').replace(/〔([^〕?]*)\??〕/g, '$1');
const check = CHECK.map((c) => ({
  q: c.q,
  kind: c.kind,
  say: c.say,
  src: c.src.map(([id, quote]) => {
    const e = raw.find((x) => x.id === id);
    if (!e) throw new Error(`没有条目 ${id}`);
    if (!plain(e).includes(quote)) throw new Error(`${id} 里找不到原文「${quote}」`);
    return { y: J(quote), t: J(e.title), at: at(e) };
  }),
}));
const pick = (ids: string[]) =>
  ids.map((id) => {
    const e = raw.find((x) => x.id === id);
    if (!e) throw new Error(`没有条目 ${id}`);
    const b = need(e);
    return { id, t: J(e.title), y: e.parts.filter(([t]) => t !== '符' && t !== '圖').map(([t, s]) => [t, J(s)]), bh: b?.bh ?? '', at: at(e) };
  });

// 甘德图（卷二十五、二十六）：横行大类 b、时令或日干支 c、格中梦象 t、断语 g（等语）与 y（其余小字）
const gande = raw
  .filter((e) => GANDE.test(e.juan) && /夢$/.test(e.lei) && e.title)
  .map((e) => ({
    id: e.id,
    b: J(e.bu),
    c: J(e.lei),
    t: J(e.title).replace(/\s+/g, '　'),
    g: J(e.deng),
    y: J(e.parts.filter(([t]) => t === '解').map(([, s]) => s).join('')),
    at: at(e),
  }));

const out = { book: 'B102', entries, zheng, rang: pick(RANG), zhun: pick(ZHUN), check, gande };
writeFileSync(path.join(data, 'B102-menglin-jiemeng.json'), JSON.stringify(out));
console.log(`梦占 ${entries.length} 条、甘德图 ${gande.length} 格、梦徵 ${zheng.length} 条、化解 ${out.rang.length} 篇、准不准 ${out.zhun.length} 篇；缺白话 ${missing.length}`);
if (missing.length && process.argv.includes('--strict')) {
  console.error(missing.slice(0, 20).join(' '));
  process.exit(1);
}
