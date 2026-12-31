/** 推算「起名」：看一个名字的笔画五格、读音、用字，或按生日配名。字表在本机解开（domain/qiming.ts）。 */
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { openAccount } from '../../AccountFrame';
import { shareCard, copyWords } from '../toolShareLazy';
import { CARD_NOTE } from '../../../domain/shareLimit';
import { shareBase } from '../../../domain/shareBase';
import { bornKids, jiaDue, useJia, useJiaStore, isLichunDay, LICHUN_NOTE, toBeijing, yearGz } from '../../../services/jia';
import { animalOf } from '../../../domain/animalOf';
import { SANCAI_RANK, WX5, baziCount, famousOf, buSay, buWx, goodCombos, gradeOf, hasXieyin, heedN, nameVerdict, norm81, parsePinyin, peizi, relWord, sancaiOf, shapeWx, twins, shengxiaoParts, hkSpell, twPassport, zhuyin, shu81, soundWx, strokesOf, toJian, wuge, wugeB094, wxOfNum, yinyunHints, yongziHints, ziLib, type NannvData, type Peizi, type PoolZi, type SancaiTables, type Shu81, type YinyunData, type ZiLib } from '../../../domain/qiming';
import type { Solar as SolarType } from 'lunar-javascript';
import { localRegion } from '../../../domain/products';
import { KeepNote, bornOf, nowParts, okTime, BadTime, FastNote, split, TrialCtx, Spend, lastBirth, noteBirth, useSaved, useDraft, useReplay, Form, Fetching, useReveal, Live, useBad, Bad, RANGE_SAY, Hint, TimeZh, LATE_ZI, friendLink } from '../toolKit';
import { BirthInput } from '../../BirthInput';
import { Answer, More, Tag, Todo } from '../answer';
import { Say } from '../../Say';
import { Bits, tidy, toldAs } from '../../tidy';
import { onlyHere, stays } from '../../../services/stays';
import { cnDate, bornSum, lichunSay, otherYear, SetPick, shuExtra, inRange, qmTables } from '../toolBase';
import './Qiming.css';
import { DateBox } from '../../DateBox';

interface B095Zi { 字: string; 五行: string | null }
interface PeiziZi { z: string; wx: string; wxs: string; sex: string | null; lei: string | null }
/** 字五行的依据，给用户看（qiming-peizi.json 的 wxs → 书名）。 */
const WXS: Record<string, string> = { 易经与起名: '《易经与起名》', 五行起名详解: '《五行起名详解》', '五行起名详解·偏旁': '《五行起名详解》看偏旁', '五行起名详解·读音': '《五行起名详解》看读音' };
interface QmData { lib: ZiLib; t81: Shu81; yy: YinyunData; nannv: NannvData; yitizi: Set<string>; wx: Map<string, readonly [string, string]>; baihua: Record<string, string>; peizi: PeiziZi[]; sancai: SancaiTables; ziyi: Record<string, string>; sx: { b095: Parameters<typeof shengxiaoParts>[1]; b094: Parameters<typeof shengxiaoParts>[2] }; yue: Record<string, string> }
let qmP: Promise<QmData> | null = null;
/** 历法库和字表都在表单出来以后才下（慢网先看得见要填的框）。没到之前排不了八字，点「测算」会等它。 */
let Solar: typeof SolarType;
const loadSolar = async () => { Solar ??= (await import('lunar-javascript')).Solar; };
/** 发出去的链接只写「朋友发来的」，不带名字和生日。 */
const friendUrl = () => `${shareBase()}#/tuisuan/qiming?from=1`;
const loadQm = () => {
  qmP ??= Promise.all([qmTables(), loadSolar(), import('pinyin-pro')]).then(([t]) => {
    const b095 = (t['B095-zidian.json'] as unknown as { entries: B095Zi[] }).entries;
    const peizi = (t['qiming-peizi.json'] as unknown as { zi: PeiziZi[] }).zi;
    return {
      lib: ziLib(t['qiming-zi.json'] as never),
      t81: shu81(t['qiming-wuge.json'] as never),
      yy: t['B096-yinyun.json'] as never,
      nannv: t['B096-nannv.json'] as never,
      yitizi: new Set((t['B096-yitizi.json'] as unknown as { groups: { 异体: string[] }[] }).groups.flatMap((g) => g.异体)),
      // 字五行 [五行, 依据]：B095 字库优先，字库没收的取 qiming-peizi.json 合编时定的（六十四卦起名用字所注、《五行起名详解》补）
      wx: new Map([...peizi.map((e) => [e.z, [e.wx, WXS[e.wxs] ?? '']] as const), ...b095.filter((e) => e.五行).map((e) => [e.字, [e.五行!, WXS.易经与起名]] as const)]),
      peizi,
      sancai: { b095: t['B095-sancai.json'] as never, b093: t['B093-sancai.json'] as never },
      baihua: (t['qiming-81-baihua.json'] as unknown as { 白话: Record<string, string> }).白话,
      ziyi: (t['qiming-ziyi.json'] as unknown as { ziyi: Record<string, string> }).ziyi,
      sx: { b095: (t['B095-shengxiao-full.json'] as unknown as { items: QmData['sx']['b095'] }).items, b094: (t['B094-shengxiao.json'] as unknown as { items: QmData['sx']['b094'] }).items },
      yue: (t['qiming-yue.json'] as unknown as { chars: Record<string, string> }).chars,
    };
  });
  qmP.catch(() => (qmP = null));
  return qmP;
};
const GRADE_CLASS: Record<string, string> = { 吉: 'is-ji', 半吉: '', 凶: 'is-xiong' };
const GE: { k: 'tian' | 'ren' | 'di' | 'wai' | 'zong'; name: string; say: string }[] = [
  { k: 'ren', name: '人格', say: '代表本人：性格和一生的基本运势，叫「主运」，最要紧。由姓的末字加名的首字算出。' },
  { k: 'di', name: '地格', say: '代表中年以前（约三十六岁前）的运势，也看出身和家庭，叫「前运」。由名字各字相加。' },
  { k: 'zong', name: '总格', say: '代表中年以后到晚年的运势，叫「后运」。全名笔画之和。' },
  { k: 'wai', name: '外格', say: '代表和外人的关系：朋友、同事、社交，叫「副运」。' },
  { k: 'tian', name: '天格', say: '代表祖上和父母，只由姓算出，自己改不了，书中说影响不大。' },
];
/** 这个字要不要让人选繁体：填的是简体，且确有两种以上不同的繁体写法（字库把简体本字也列作一种，不算）。 */
const multiFan = (c: string, e?: NonNullable<ReturnType<ZiLib['get']>>) => !!e?.fan_all && c === e.z && e.fan !== e.z && e.fan_all.filter((x) => x.z !== e.z).length >= 2;
/** 这个字的繁体；填的就是繁体的照填的。 */
const fanOf = (c: string, e?: NonNullable<ReturnType<ZiLib['get']>>) => (e && c === e.z ? e.fan : c);
const isHan = (s: string) => /^\p{Script=Han}+$/u.test(s); // 含扩展区（如「𠀀」）：字表里没有的字另说「笔画查不到」
/** 字的声母（姓、名比较开头的音用；没有声母的返回空串）。 */
const iniOf = (py: string) => parsePinyin(py)[0];
type Pinyin = (s: string, o: Record<string, unknown>) => string | string[];
/** 想要、不要的字：一个字、一个词（「安、宁」「平安」），整句的不拆开配名字。 */
const badZi = (t?: string) => ((xs) => !xs.length ? undefined : !isHan(xs.join('')) ? '请填汉字。' : xs.some((x) => [...x].length > 4) ? '一个字一个字写，隔开，如「安、宁」。' : undefined)((t ?? '').split(/[\s、，,。；;/]+/).filter(Boolean));
/** gender '都'＝还不知道，男女都看（第十轮 p15-2：不再默认「不分」，先问一声再算）；want、avoid＝想要、不要的字。 */
interface QmForm { xing: string; ming: string; gender: string; len: string; date: string; time: string; want?: string; avoid?: string }
/** 还不知道男女的：偏男孩、偏女孩、男女都行隔着排，各自的先后不变（盲审七 y12f-14） */
function mixSex(l: Peizi[], on: boolean): Peizi[] {
  const n: Record<string, number> = {};
  return on ? l.map((p) => [p, (n[p.sex] = (n[p.sex] ?? 0) + 1)] as const).sort((a, b) => a[1] - b[1]).map(([p]) => p) : l;
}
/** 双胞胎（D-0039）：两个孩子各按男、女取字。 */
const TWIN: Record<string, [string, string]> = { 龙凤: ['男', '女'], 双男: ['男', '男'], 双女: ['女', '女'] };
const TWIN_SAY: Record<string, string> = { 龙凤: '龙凤胎', 双男: '双胞胎男孩', 双女: '双胞胎女孩' };
/** 名取几个字：名已经填了的跟着填的走。 */
const lenOf = (f: QmForm) => (f.ming ? ([...f.ming].length === 1 ? '1' : '2') : f.len);
const sexOf = (g: string) => (g === '都' || TWIN[g] ? '' : g);
const LEAN = { 男: '偏男孩', 女: '偏女孩', '': '男女都行' } as const;
/** fromList：从名单点「看这个名字」来的（名单照旧展开）；自己填的名字，名单收起（第三轮试用 y1）。 */
type Pz = Peizi & { mark: string; show: string };
interface QmRun { form: QmForm; py: { num: string[]; mark: string[] }; pz: Pz[]; pairs?: { a: Pz; b: Pz; zi: string }[]; pool: PoolZi[]; que: string[]; /** 想要的字配不上时：是哪几个字、去掉它能配几个（第十轮复测 p23-N1）。 */ noWant?: { zi: string; left: number }; bazi: { pillars: string[]; count: Record<string, number>; withTime: boolean } | null; fromList: boolean }
/** 「一诺」不读成 yí nuò：名字按字的本调注音（第三轮试用 m3）。 */
/** 窄屏下 .dj-share 两列：带孩子名字的长按钮占满一行。 */
const WIDE = { gridColumn: '1 / -1' } as const;
const PY_OPT = { toneSandhi: false } as const;
/** 几个字：一个说「这个字」，两个说「这两个字」（第三轮试用 u5：「龘、靐」这个字）。 */
const theseZi = (n: number) => (n === 1 ? '这个字' : n === 2 ? '这两个字' : '这几个字');

/** 八字四柱（没填时刻只排三柱）。 */
/** 没填时刻按中午；立春当天出生的按当天就算新的一年（与「我家」、合婚同一口径，第七轮 C6）。 */
const noonOr = (date: string, time: string) => (okTime(time) ? time : isLichunDay(date) ? '23:59' : '12:00'); // 看不懂的时刻按没填（pk5 BadTime）
function baziOf(date: string, time: string) {
  if (!date) return null;
  const p = split(date, noonOr(date, time));
  try {
    const ec = Solar.fromYmdHms(p.y, p.m, p.d, p.hh, p.mm, 0).getLunar().getEightChar();
    const pillars = [ec.getYear(), ec.getMonth(), ec.getDay(), ...(okTime(time) ? [ec.getTime()] : [])];
    return { pillars, count: baziCount(pillars), withTime: okTime(time) };
  } catch {
    return null;
  }
}
/** 生肖按立春分（第三轮试用：2026 年生的宝宝属马还是属羊）。 */
/** 预产期前后 15 天内交节：早几天、晚几天出生，月柱就不同（第六轮 I-10）。 */
function jieNear(date: string): string {
  const p = split(date, '12:00');
  const l = Solar.fromYmd(p.y, p.m, p.d).getLunar();
  const t0 = Date.parse(`${date}T12:00:00Z`);
  const near = [l.getPrevJie(true), l.getNextJie(true)].find((j) => Math.abs(Date.parse(`${j.getSolar().toYmd()}T12:00:00Z`) - t0) <= 15 * 86400000);
  if (!near) return '';
  const s = near.getSolar();
  return `${s.getMonth()}月${s.getDay()}日交${near.getName()}，在这天以前、以后出生，月柱不一样。`;
}
// 和四柱、关煞、「我家」同一个算法：填了时刻的，立春当天交节前仍算上一年（原来只看日期，同一页四柱是乙巳、用字却按属马，盲审三 t28m-1）
const gzOf = (date: string, time: string) => (inRange(date) ? yearGz(date, okTime(time) ? time : undefined) : undefined);
function shengxiaoOf(date: string, time: string): string {
  const gz = gzOf(date, time);
  return gz ? animalOf(gz) : '';
}

/** 配字的候选字：书中「起名用字」合编表（qiming-peizi.json），按性别取（男孩不取阴柔的字、女孩不取阳刚的字），去掉姓里的字。 */
function poolOf(d: QmData, gender: string, skip: string, pinyin: Pinyin): PoolZi[] {
  return d.peizi.flatMap((e) => {
    const z = d.lib.get(e.z);
    if (!z || skip.includes(e.z) || (gender && e.sex && e.sex !== gender) || (gender === '男' && e.lei === '柔') || (gender === '女' && e.lei === '刚')) return [];
    return [{ z: e.z, n: strokesOf(z, z.fan), wx: e.wx ?? '', py: pinyin(e.z, { toneType: 'num' }) as string, sex: e.sex, lei: e.lei }];
  });
}

/** 字五行 [五行, 依据]：书中所注 → 偏旁 → 读音的声母（《五行起名详解》）；都定不了返回 null。py 带数字声调。 */
function ziWxOf(d: QmData, ch: string, py: string): readonly [string, string] | null {
  const e = d.lib.get(ch);
  const hit = d.wx.get(ch) ?? d.wx.get(e?.z ?? '');
  if (hit) return hit;
  const s = shapeWx(e);
  if (s) return [s, WXS['五行起名详解·偏旁']];
  const v = soundWx(py);
  return v ? [v, WXS['五行起名详解·读音']] : null;
}

/** 收藏的名字：存下当时算出的结果，比较时不再重算（只存本机）。 */
interface QmFav { name: string; /** 男孩名、女孩名、都行（早先存的没有） */ sex?: '男' | '女' | ''; mark: string; zis: { z: string; wx: string; yi: string; n: number }[]; ren: number; di: number; zong: number; sancai: string; bu: string; /** bu 按哪天出生算的（早先存的没有） */ born?: string }
const FAV_KEY = 'huangli.qiming.fav.v1';
const loadFav = (): QmFav[] => {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return Array.isArray(l) ? l.filter((x): x is QmFav => typeof x?.name === 'string' && Array.isArray(x.zis)) : [];
  } catch {
    return [];
  }
};
/** 笔画旁的一句：按康熙字典笔画（创始人定），和手写的不同是正常的（D-0047）。 */
export const KX_SAY = '笔画按康熙字典的繁体字来数（偏旁还原成本字，如「氵」算 4 画），和平时手写的笔画数不一样是正常的。';
/** 一个名字的收藏卡：姓、名的笔画按默认繁体算（一简多繁的按字库首选）。 */
// 候选、详情、收藏、分享都用同一口径。没有时辰时，不能把六个字当作完整八字。
const birthWording = (text: string, partial: boolean) => partial ? text.replace(/出生时间里缺的/g, '出生年月日里没有的') : text;
function favOf(d: QmData, xing: string, ming: string, num: string[], mark: string[], que: string[], partial: boolean, born = ''): QmFav | null {
  const chars = [...xing, ...ming];
  const ents = chars.map((c) => d.lib.get(c));
  if (ents.some((e) => !e)) return null;
  const n = ents.map((e) => strokesOf(e!, e!.fan));
  const fu = [...xing].length;
  const w = wuge(n.slice(0, fu), n.slice(fu));
  if (!w) return null;
  const zis = chars.map((c, i) => ({ z: c, wx: ziWxOf(d, c, num[i] ?? '')?.[0] ?? '', yi: i >= fu ? d.ziyi[ents[i]!.z] ?? '' : '', n: n[i] }));
  const bu = buWx(que, zis.slice(fu).map((z) => z.wx), w);
  return { name: xing + ming, mark: mark.join(' '), zis, ren: w.ren, di: w.di, zong: w.zong, sancai: sancaiOf(w, d.sancai).grade, bu: que.length ? birthWording(buSay(que, bu), partial) : '', ...(que.length && born ? { born } : {}) };
}

export default function QimingTool() {
  const [jia] = useJia();
  const [store] = useJiaStore();
  // 第八轮 P9（w10 z7）：「我家」只有一个已出生的孩子时，生日、性别、时刻直接带入（和小儿关煞一样）；几个孩子的照旧点按钮选
  const born = bornKids(jia, nowParts().date).filter((k) => k.birth && k.birth <= nowParts().date);
  const fresh = born.filter((k) => Date.parse(nowParts().date) - Date.parse(k.birth) < 100 * 864e5); // 家里几个孩子，刚生的只有一个：要起名的就是他（盲审四 v12m-4）
  const k0 = born.length === 1 ? born[0] : fresh.length === 1 ? fresh[0] : undefined;
  const savedQm = useSaved<QmForm>((x) => !k0 || x.date === k0.birth);
  const kid = born.length ? undefined : lastBirth('kid');
  const [form, setForm] = useDraft<QmForm>('qiming', savedQm ?? { xing: '', ming: '', gender: (k0 ? k0.sex : kid?.sex) ?? '', len: '2', date: (k0 ?? kid)?.birth ?? '', time: (k0 ?? kid)?.time ?? '' }, jia.name);
  // 第九轮 T7（w10-R1）：生日是那个孩子的、性别还空着（早先的草稿），进来就把性别也带上
  useEffect(() => { if (k0?.sex && !form.gender && form.date === k0.birth && savedQm === undefined) setForm({ ...form, gender: k0.sex }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const due = jiaDue(jia, nowParts().date); // 按预产期先试的不算用掉那一次，生了还要按真生日核对（r13-B1）
  const [ran, setRan] = useState<QmRun | null>(null);
  const [fan, setFan] = useState<Record<number, string>>({});
  const [data, setData] = useState<QmData | 'net' | null>(null);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const trial = useContext(TrialCtx);
  const [fav, setFav] = useState<QmFav[]>(loadFav);
  const [favIn, setFavIn] = useState(() => /[?&]fav=1/.test(location.hash)); // 点「收藏的名字」来的，不滚到上次那个结果（r23-C）
  const favY = useRef(0);
  const [favCopied, setFavCopied] = useState('');
  const [shared, setShared] = useState('');
  const [friend] = useState(() => !!friendLink());
  // 起名长结果在移动 WebKit 平滑滚动时偶尔停在表单中间。
  const resRef = useReveal(busy || favIn ? null : data === 'net' ? 'net' : ran);
  const set = (p: Partial<QmForm>) => { setFavIn(false); setForm({ ...form, ...p }); };
  // 有收藏时先取字表，进页面就能看到收藏的名字（第四轮 I-50）
  // 慢网（2026-12-25）：表单先出来，字表、拼音、历法库随后在后台下，点「测算」时多半已经到了；没到就等，按钮上写「正在取字」
  const [got, setGot] = useState(!!Solar);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (trial?.spent && !fav.length) return;
    void loadSolar().then(() => setGot(true), () => {});
    void loadQm().then((d) => { setReady(true); if (fav.length) setData((x) => x ?? d); }, () => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // 「我的」点「收藏的名字」进来：停在那张单子上，不从空表单找起（r23-C）
  useEffect(() => { if (data && data !== 'net' && /[?&]fav=1/.test(location.hash)) [0, 300, 900].forEach((ms) => setTimeout(() => requestAnimationFrame(() => { if (!/[?&]fav=1/.test(location.hash) || (ms && Math.abs(scrollY - favY.current) > 2)) return; const el = document.getElementById('qm-fav'); el?.scrollIntoView?.({ block: 'start' }); el?.focus?.({ preventScroll: true }); favY.current = scrollY; }), ms)) /* 上回的结果晚一步出来会把它顶下去，自己没滑动过的再对一次（r23e-3） */; }, [!data]); // eslint-disable-line react-hooks/exhaustive-deps
  // 别的设备合进来的、另一个标签页改的：重读，不然下一次收藏会拿旧单子盖掉（D-0041）
  useEffect(() => { const on = () => setFav(loadFav()); window.addEventListener('storage', on); return () => window.removeEventListener('storage', on); }, []);
  const saveFav = (l: QmFav[]) => {
    setFavCopied('');
    setFav(l);
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(l));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
  };
  /** 收藏或取消；最多留 12 个（两个孩子各留几个，第十一轮 r23-8）。 */
  const toggleFav = (name: string, make: () => QmFav | null, sex: '男' | '女' | '' = '') => {
    if (fav.some((x) => x.name === name)) return saveFav(fav.filter((x) => x.name !== name));
    const f = make();
    if (f) saveFav([...fav, { ...f, sex }].slice(-12));
  };
  /** keepPage：从名单点「看这个名字」时名单不换批（第二轮试用 n2）。 */
  /** 从名单点进一个名字：记下是哪一个，返回时回到名单原位置（第十轮 p23-1）。 */
  const from = useRef('');
  const openName = (ming: string) => {
    from.current = ming;
    history.pushState({ ...(history.state ?? {}), qmName: 1 }, '', location.href); // 手机返回键先回名单，不退出这一项
    void run({ ming }, true);
  };
  const back = useRef(() => {});
  back.current = () => {
    const m = from.current;
    if (!m) return;
    from.current = '';
    void run({ ming: '' }, true).then(() => setTimeout(() => document.querySelector<HTMLElement>(`[data-ming="${m}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' }), 120)); // 等结果定位（useReveal）之后再翻到那个名字
  };
  useEffect(() => {
    const pop = () => back.current();
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  const run = async (over?: Partial<QmForm>, keepPage = false) => {
    const f = { ...form, ...over, xing: (over?.xing ?? form.xing).replace(/\s/g, ''), ming: (over?.ming ?? form.ming).replace(/\s/g, '') };
    const fu = [...f.xing].length;
    const mn = [...f.ming].length;
    // 校验不过：上一个名字的结果收掉（2026-12-14：填错姓后下面还留着上一个名字的结果），错话写在那一栏下面
    const why: [string, string] | null = !isHan(f.xing) || fu > 2 ? ['xing', '姓请填一个或两个汉字（复姓填两个字，如「欧阳」）。']
      : f.ming && (!isHan(f.ming) || mn > 3) ? ['ming', '名请填一到三个汉字；不填名，就只帮你配名字。']
      : fu === 2 && mn === 3 ? ['ming', '复姓的名字，名请填一到两个字。']
      : !f.ming && !f.gender ? ['gender', '先选男孩还是女孩；还不知道的，选「还不知道」。']
      : badZi(f.want) ? ['want', badZi(f.want)!] : badZi(f.avoid) ? ['avoid', badZi(f.avoid)!]
      : f.date && !inRange(f.date) ? ['date', `出生日期请填 ${RANGE_SAY}。`]
      : null;
    if (why) {
      setRan(null);
      return fail(...why, why[0] === 'xing' && !f.ming && !f.gender && ['gender', '先选男孩还是女孩；还不知道的，选「还不知道」。']);
    }
    ok();
    setShared('');
    setBusy(true);
    try {
      // 第八轮 U9（z11、z13）：字表约 290KB，网慢时第一次常取不到，自动再取一次
      // 等了很久才断的（一分钟没回）不再自动取：再等一分钟才说「没取到」，人早走了；很快就失败的才自动再试
      const t0 = Date.now();
      const d = await loadQm().catch((e) => { if (Date.now() - t0 > 20000) throw e; return new Promise((r) => setTimeout(r, 1200)).then(loadQm); });
      const { pinyin } = (await import('pinyin-pro')) as unknown as { pinyin: Pinyin };
      const name = f.xing + f.ming;
      const py = { num: pinyin(name, { toneType: 'num', type: 'array', surname: 'head', ...PY_OPT }) as string[], mark: pinyin(name, { type: 'array', surname: 'head', ...PY_OPT }) as string[] };
      const bazi = baziOf(f.date, f.time);
      const que = bazi ? WX5.filter((x) => bazi.count[x] === 0) : [];
      const xe = [...f.xing].map((c) => d.lib.get(c));
      // 姓写的是繁体（如「黃」），配出的名字也用繁体（字库默认繁体字形，笔画也按它算）
      const fanXing = [...f.xing].some((c) => d.lib.isFan(c));
      const avoid = f.avoid ?? '';
      const pool = poolOf(d, sexOf(f.gender), f.xing, pinyin).filter((z) => !avoid.includes(z.z));
      // 想要的字不在起名用字表里的，字库里有就加进来
      const want = [...(f.want ?? '')].map((c) => d.lib.get(c)?.z ?? '').filter((c) => c && !f.xing.includes(c));
      for (const c of new Set(want)) if (!pool.some((z) => z.z === c)) {
        const e = d.lib.get(c)!;
        const num = pinyin(c, { toneType: 'num' }) as string;
        pool.push({ z: c, n: strokesOf(e, e.fan), wx: ziWxOf(d, c, num)?.[0] ?? '', py: num, sex: null, lei: null });
      }
      // 已经占了三个以上的五行，算过多（八个字分五样，平均不到两个）
      const duo = bazi ? WX5.filter((x) => bazi.count[x] >= 3) : [];
      const twin = f.ming ? undefined : TWIN[f.gender];
      const match = (w: string) => peizi(f.xing, xe.map((e) => strokesOf(e!, e!.fan)), py.num.slice(0, fu), pool, lenOf(f) === '1' ? 1 : 2, d.t81, que, d.yy, d.sancai, 120, true, { duo, want: w });
      const dress = (p: Peizi): Pz => ({
        ...p,
        show: fanXing ? [...p.ming].map((c) => d.lib.get(c)?.fan ?? c).join('') : p.ming,
        mark: (pinyin(f.xing + p.ming, { type: 'array', surname: 'head', ...PY_OPT }) as string[]).join(' '),
      });
      const pz = xe.every(Boolean) && !twin ? mixSex(match(want.join('')), !f.gender).map(dress) : [];
      /** 双胞胎：男孩、女孩各配一份，再挑能成对的（两个字的名，共一个字）。 */
      const sexPool = (sex: string) => pool.filter((z) => (!z.sex || z.sex === sex) && z.lei !== (sex === '男' ? '柔' : '刚'));
      const twinList = (sex: string) => peizi(f.xing, xe.map((e) => strokesOf(e!, e!.fan)), py.num.slice(0, fu), sexPool(sex), 2, d.t81, que, d.yy, d.sancai, 4000, false, { duo, want: want.join(''), loose: true });
      const la = twin && xe.every(Boolean) ? twinList(twin[0]) : [];
      const pairs = twin && twins(la, twin[1] === twin[0] ? la : twinList(twin[1])).map((x) => ({ a: dress(x.a), b: dress(x.b), zi: x.zi }));
      setData(d);
      setFan({});
      if (!keepPage) setPage(0);
      setForm(f);
      setRan({ form: f, py, pz, pairs, pool, que, ...(want.length && !pz.length && !twin && xe.every(Boolean) ? { noWant: { zi: want.join('、'), left: match('').length } } : {}), bazi, fromList: keepPage });
      if (f.gender !== '都' && !TWIN[f.gender]) noteBirth({ birth: f.date, time: f.time, sex: f.gender as '男' | '女' | '' });
    } catch {
      setData('net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(() => run({ gender: form.gender || '都' }), savedQm !== undefined); // 早先存的试用没有选性别的，按都看算
  const f2 = { ...form, xing: form.xing.trim(), ming: form.ming.trim() };
  const stale = !!ran && JSON.stringify(ran.form) !== JSON.stringify(f2);
  let res: ReactNode = null;
  let live = '';
  if (data === 'net') res = <Fetching what="起名用的字表" busy={busy} net retry={() => void run()} />;
  else if (data && ran) {
    const rf = { ...ran.form, gender: sexOf(ran.form.gender), len: lenOf(ran.form) };
    const { py, pz, que, bazi } = ran;
    const fu = [...rf.xing].length;
    const chars = [...rf.xing, ...rf.ming];
    const ents = chars.map((c) => data.lib.get(c));
    const missing = chars.filter((_, i) => !ents[i]);
    const mute = chars.filter((_, i) => !/[a-zü\u00e0-\u01dc]/.test(py.mark[i] ?? '')); // 拼音也取不到的（取不到时给回原字）
    const want0 = [...(rf.want ?? '')].filter((c) => isHan(c)).join('、');
    const missingXing = [...rf.xing].filter((c) => !data.lib.get(c));
    const strokes = ents.map((e, i) => (e ? strokesOf(e, fan[i] ?? e.fan) : 0));
    const hasMing = !!rf.ming;
    const w = hasMing && !missing.length ? wuge(strokes.slice(0, fu), strokes.slice(fu)) : null;
    const w94 = hasMing && !missing.length ? wugeB094(strokes.slice(0, fu), strokes.slice(fu)) : null;
    /** [五行, 依据] 或 null。 */
    const ziWxS = (i: number) => ziWxOf(data, chars[i], py.num[i] ?? '');
    const ziWx = (i: number) => ziWxS(i)?.[0] ?? null;
    const mingIdx = chars.map((_, i) => i).filter((i) => i >= fu);
    const bu = buWx(que, mingIdx.map(ziWx).filter(Boolean) as string[], w);
    // 补上的依据：哪个字属什么（按哪本书），哪一格属什么（第二轮试用 u3：「恒」标水像算错）
    const buWhy = [
      ...mingIdx.flatMap((i) => {
        const s = ziWxS(i);
        const sh = shapeWx(ents[i]);
        return s && bu.includes(s[0]) ? [`「${chars[i]}」属${s[0]}${sh && sh !== s[0] ? `（按读音；按偏旁是${sh}）` : ''}`] : [];
      }),
      ...(w ? (['ren', 'di', 'zong'] as const).filter((k) => bu.includes(wxOfNum(w[k]))).map((k) => `笔画${GE.find((g) => g.k === k)!.name} ${w[k]} 属${wxOfNum(w[k])}`) : []),
    ];
    const yin = hasMing && !mute.length ? yinyunHints(rf.xing + rf.ming, py.num, fu, data.yy) : [];
    // 和知名人物同名、同音的，算作用字要留意的一条（第四轮 I-23：自填「李易峰」说「用字没问题」）
    const fame = hasMing ? famousOf(toJian(data.lib, rf.xing + rf.ming), py.num) : {};
    const yong = hasMing
      ? [...yongziHints(rf.xing, rf.ming, rf.gender, data.lib, data.yitizi, data.nannv), ...(fame.same ? [`和知名人物「${fame.same}」同名，叫起来容易被联想到，起名时最好避开`] : fame.sound ? [`读音和知名人物「${fame.sound}」相同或相近，叫起来容易被联想到`] : [])]
      : [];
    // 读音规则按普通话；繁体（多是港澳台）用户不因普通话读音扣分（第四轮 I-25）
    const putonghua = typeof document === 'undefined' || document.documentElement.lang !== 'zh-Hant';
    const combos = missingXing.length ? [] : goodCombos(strokes.slice(0, fu), rf.len === '1' ? 1 : 2, data.t81);
    // 名单不设上限，一批批往下翻，翻完为止（第三轮 I-16）；门槛不降
    const PER = 12;
    const shown = pz.slice(0, (page + 1) * PER);
    const left = pz.length - shown.length;
    const grade = (n: number) => gradeOf(n, data.t81);
    const sc = w ? sancaiOf(w, data.sancai) : null;
    const partial = !!bazi && !bazi.withTime;
    const describe = (text: string) => birthWording(text, partial);
    const verdict = w ? describe(nameVerdict({ grades: [w.ren, w.di, w.zong].map(grade), sancai: sc?.grade, yin: putonghua ? yin.length : 0, yong: yong.length, xie: putonghua && hasXieyin(yin, rf.xing + rf.ming), que, bu })) : '';
    const mineFav = hasMing && w ? favOf(data, rf.xing, rf.ming, py.num, py.mark, que, partial, rf.date) : null;
    live = hasMing ? `${rf.xing}${rf.ming}：${verdict}` : ran.pairs ? `已配出 ${ran.pairs.length} 对名字` : pz.length ? `已配出 ${pz.length} 个名字` : '没有配出名字';
    const isFav = (name: string) => fav.some((x) => x.name === name);
    /** 粤拼与香港证件拼法（字库没有粤语读音的字就不给）；台湾的给注音与台湾护照拼法（第七轮 K10，x20）。 */
    const tw = localRegion() === 'TW';
    const twLine = (marks: string[]) => `注音 ${marks.map(zhuyin).join(' ')}；台湾护照拼法参考（威妥玛）${twPassport(marks.slice(0, fu), marks.slice(fu))}`;
    const yueLine = (cs: string[], marks: string[]) => {
      if (tw) return marks.length === cs.length ? twLine(marks) : '';
      const all = cs.map((c) => data.yue[data.lib.get(c)?.z ?? c]);
      if (all.some((x) => !x)) return '';
      const yue = all.map((x) => x.split(' ')[0]);
      return `粤语拼音 ${yue.join(' ')}；香港证件拼法参考 ${yue.map(hkSpell).join(' ')}`;
    };
    /** 名单里的一个名字；rank 是名字前的小字，sex 收藏时记下是男孩名还是女孩名。 */
    const nameRow = (p: Pz, rank: string | false, sex: '男' | '女' | '' = (rf.gender || p.sex) as '男' | '女' | '') => {
      const zs = [...p.show];
      const byZi = zs.flatMap((z, k) => (p.fill.includes(p.wx[k]) ? [`${z}属${p.wx[k]}`] : [])); // 第十轮复测 y3-N10：哪个字带哪样
      const byGe = p.fill.filter((q) => !p.wx.includes(q));
      const none = que.length > 0 && !p.fill.length && `没补${que.join('、')}`; // 别的名字都有「某属木」，这个没有的说明白（大屏 16）
      const name = rf.xing + p.show;
      const lean = !rf.gender && !ran.pairs && LEAN[p.sex]; // 还不知道男女的，和五行标签放一行；挤在拼音后面拼音就要折行
      return (
        <>
          <p className="qm-pz-name">{rank && <span className="qm-rank">{rank}</span>}<b>{tidy(name)}</b><span>{p.mark}</span>
            {/* 第十轮复测 y3-N4：两个大按钮收成一行里的小字钮，一屏看得到五六个名字 */}
            {/* 2026-12-14：免费的 1 次用过后，名单里的「看这个名字」点了去开通（原来能绕过次数看任意名字）；第十轮 p23-9：不再每张卡都写「开通会员」 */}
            <span className="qm-acts no-print">
              {trial?.spent ? <button type="button" aria-label="看这个名字（会员）" onClick={() => openAccount('join')}>细看</button> : <button type="button" aria-label="看这个名字" disabled={busy || stale} onClick={() => openName(p.show)}>细看</button>}
              <button type="button" aria-pressed={isFav(name)} onClick={() => toggleFav(name, () => favOf(data, rf.xing, p.show, [...py.num.slice(0, fu), ...[...p.ming].map(() => '')], p.mark.split(' '), que, partial, rf.date), sex)}>{isFav(name) ? '已收藏' : '收藏'}</button>
            </span></p>
          {/* 第四轮 I-12：粤拼与证件拼法只在繁体（多是港澳）显示，简体不显示 */}
          {yueLine([...rf.xing, ...p.ming], p.mark.split(' ')) && <p className="qm-yue">{tidy(yueLine([...rf.xing, ...p.ming], p.mark.split(' ')))}</p>}
          {p.jin && <p className="dj-lead">{tidy(["读音和知名人物「", p.jin, "」相同或相近，叫起来容易被联想到。"])}</p>}
          <p className="qm-yi"><Bits>{[...p.ming].map((c, k) => `${zs[k]}：${data.ziyi[c] ?? ''}`).join('；')}</Bits>{(lean || none || byZi.length + byGe.length > 0) && <>{' '}<span className="qm-tags">{lean && <Tag tone="ping">{lean}</Tag>}{byZi.map((x) => <Tag key={x} tone="ji">{x}</Tag>)}{byGe.length > 0 && <Tag tone="ping">{`笔画补${byGe.join('、')}`}</Tag>}{none && <Tag tone="ping">{none}</Tag>}</span></>}</p>
          {isFav(name) && <p className="qm-go no-print"><button type="button" onClick={() => document.getElementById('qm-fav')?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>已收藏 {fav.length} 个，去比较</button></p>}
        </>
      );
    };
    const pzList = pz.length ? (
      <>
        <ul className={fu > 1 ? 'qm-pz is-fu' : 'qm-pz'}>
          {shown.map((p, i) => <li key={p.ming} data-ming={p.show}>{nameRow(p, pz.length > 1 && `第 ${i + 1}`)}</li>)}
        </ul>
        {left > 0 ? (
          <p className="dj-share"><button type="button" onClick={() => setPage(page + 1)}>再看 {Math.min(PER, left)} 个<span className="alm-nw">（还有 {left} 个）</span></button></p>
        ) : (
          <p className="dj-lead">{tidy([pz.length > 1 ? `${pz.length} 个都列在这里了。` : '合适的只有这一个。', pz.length <= 5 ? `书上要笔画数都吉、读音也顺，${rf.xing}姓${rf.len === '1' ? '单名' : want0 ? `带「${want0}」字的名字` : '的名字'}里合得上的就这么多。` /* 说清为什么少（iPhone 实拍 App-41） */ : '', rf.len === '1' ? '想多看几个，可以改成两个字的名字。' : want0 ? `想多看几个，去掉「${want0}」再看。` : hasMing ? '' : '也可以看下面「自己挑字的建议」。'])}</p>
        )}
        {stale && <p className="dj-lead" role="status">{tidy("填的内容改了，再点一次「看结果」。")}</p>}
      </>
    ) : null;
    const pickHow = <p>{tidy(`用字取自《易经与起名》《起名指南》的起名用字和现在常用的起名字，去掉生僻、老气、字义不宜作名和不合性别的字；笔画按康熙字典算，只留人格、地格、总格三个数都吉、三才也不凶的，名字的字不和姓同一个声母，读音没有《起名指南》说的毛病${que.length ? '；用字能补上所缺五行的排在前面（标着哪个字属什么），靠笔画数补的在后（标「笔画补」），再加上已经过多的那样五行的往后排' : ''}${rf.gender ? '' : '；没选男孩女孩，男名、女名和中性名轮流排'}。每个字后附五行和常用字义；五行大体按读音定，和按偏旁定的常不一样（如「峰」按读音属水，按山字旁是土）。`)}</p>;
    /** 双胞胎：一对一张卡，两个名字上下放。 */
    const pairList = ran.pairs?.length ? (
      <>
        <ul className={fu > 1 ? 'qm-pz is-fu' : 'qm-pz'}>
          {ran.pairs.slice(0, (page + 1) * 6).map((x, i) => (
            <li key={x.a.ming + x.b.ming} className="qm-pair">
              <p className="dj-basis">{tidy(`第 ${i + 1} 对，都带「${x.zi}」`)}</p>
              <div data-ming={x.a.show}>{nameRow(x.a, `${TWIN[ran.form.gender][0]}孩`, TWIN[ran.form.gender][0] as '男' | '女')}</div>
              <div data-ming={x.b.show}>{nameRow(x.b, `${TWIN[ran.form.gender][1]}孩`, TWIN[ran.form.gender][1] as '男' | '女')}</div>
            </li>
          ))}
        </ul>
        {ran.pairs.length > (page + 1) * 6
          ? <p className="dj-share"><button type="button" onClick={() => setPage(page + 1)}>再看几对<span className="alm-nw">（还有 {ran.pairs.length - (page + 1) * 6} 对）</span></button></p>
          : <p className="dj-lead">{tidy(`${ran.pairs.length > 1 ? `${ran.pairs.length} 对都列在这里了` : '成对的只有这一对'}。想多看，可以在「想要的字」里填一个字再看。`)}</p>}
        {stale && <p className="dj-lead" role="status">{tidy('填的内容改了，再点一次「看结果」。')}</p>}
      </>
    ) : null;
    /** 三才一行的小字：天格、人格、地格的五行连起来怎么生克（相同的不写）。 */
    const sancaiSmall = (g: NonNullable<typeof w>) => {
      const [a, b, c] = [g.tian, g.ren, g.di].map(wxOfNum);
      const rel = [...new Set([relWord(a, b), relWord(b, c)].filter((x) => x !== '相同'))]; // 「金克木，金克木」只说一次
      return rel.length ? `天格、人格、地格的五行是${a}、${b}、${c}：${rel.join('，')}` : `天格、人格、地格都属${a}`;
    };
    const sxr = shengxiaoOf(rf.date, rf.time);
    const sxParts = sxr ? shengxiaoParts(sxr, data.sx.b095, data.sx.b094) : [];
    const queSay = partial ? '出生年月日里没有' : '缺';
    // fix16 E-14：「我家」有孩子的生日、这次没带入的，提醒一句
    const kidTodo = !rf.date && jia.kids?.some((k) => k.birth) ? [<>还没用{jia.kids.filter((k) => k.birth).map((k) => k.name).join('、')}的生日：点上面「用{jia.kids.find((k) => k.birth)!.name}的生日」，会按出生日期{jia.kids.some((k) => k.birth && k.sex) ? '、按男孩女孩' : ''}配名字。</>] : !rf.date ? hasMing && missing.length ? [] /* 字库没有的字，填了生日也看不了五行 */ : [tidy(hasMing ? '填上出生日期再看，能看这个名字补不补五行。' : '填上出生日期再看，能补五行的名字会排在前面。')] : [];
    const wxRow: [ReactNode, ReactNode] | null = bazi && [
      '五行',
      que.length
        ? hasMing && w ? <>{bu.length === que.length ? '补上了' : bu.length ? '补上一部分' : '没补上'}<small>{tidy(`${partial ? '出生年月日里没有' : '出生时间里缺'}${que.join('、')}${bu.length && bu.length < que.length ? `，补上了${bu.join('、')}` : ''}${buWhy.length ? `：${buWhy.join('，')}` : ''}`)}</small></>
          : <>{`${partial ? '暂缺' : '缺'}${que.join('、')}`}<small>{tidy(partial ? `出生年月日里没有${que.join('、')}；名字里用属${que.join('、')}的字能补上。只数出生时间，姓不算在内` : `出生时间里没有${que.join('、')}；名字里用属${que.join('、')}的字能补上。只数出生时间，姓不算在内` /* 第十轮 p23-4：姓林的头一个就问木算不算 */)}</small></>
        : <>不缺<small>{tidy('出生时间里金木水火土都有，按喜欢的字义挑就好')}</small></>,
    ];
    // 起名照当地钟点排，合婚、「我家」换成北京时间：知道在海外出生、两样排出来不同的，明说（盲审七 y28f-2；统一哪种等创始人定）
    const tz = bornOf(jia, rf.date).tz, [bjD, bjT] = toBeijing(rf.date, rf.time, tz), bj = bazi?.withTime && tz ? baziOf(bjD!, bjT!) : null;
    const bjSay = bj && bj.pillars.join() !== bazi!.pillars.join() && `在国外出生的，这里照当地钟点排，是「${bazi!.pillars.join(' ')}」；八字合婚换成北京时间（${Number(bjD!.slice(5, 7))}月${Number(bjD!.slice(8))}日 ${bjT}）排，是「${bj.pillars.join(' ')}」，两处会不一样。`;
    const notes = [
      bjSay,
      // 2026-12-16 从表单挪来（表单里一填时刻就冒出来，下面整块跳）
      rf.time && !rf.date && '只填了出生时刻：要看五行，请补上出生日期再点「看结果」。',
      bazi && rf.date > nowParts().date && '按预产期试算，出生后请用实际生日核对。',
      bazi && partial && (que.length ? '没填出生时刻，五行只按年、月、日算；补上时刻，缺的那一样可能就有了。' : '没填出生时刻，只按年、月、日算，已经不缺。') /* 上面说不缺，这里不说「缺的那一样」（盲审七 y37f-2） */,
    ].filter(Boolean) as string[];
    const bad = w ? [w.ren, w.di, w.zong].filter((n) => grade(n) === '凶').length : 0;
    const sancaiBad = !!sc && sc.grade.includes('凶');
    const allJi = !!w && [w.ren, w.di, w.zong].every((n) => grade(n) === '吉');
    // 笔画或三才有凶、读音用字都没毛病：大字先说好的，条也不用提醒色（不分好坏）
    const plainOk = (bad > 0 || sancaiBad) && !(putonghua && yin.length) && !yong.length;
    const nw = ran.noWant;
    const head = hasMing
      ? `${rf.xing}${rf.ming}：${!w ? `「${missing.join('、')}」宜换常用字` : putonghua && hasXieyin(yin, rf.xing + rf.ming) ? '念出来有谐音，再想想' : bad || sancaiBad ? (plainOk ? '读着顺口、用字没问题' /* 第十轮 p08-16：没有硬伤先说好，笔画放后面 */ : '有几处可斟酌') : (putonghua && yin.length) || yong.length ? `大体不错，${heedN((putonghua ? yin.length : 0) + yong.length)}` : '整体不错'}`
      : ran.pairs?.length ? `${rf.xing}姓${TWIN_SAY[ran.form.gender]}：配好 ${ran.pairs.length} 对名字` : ran.pairs && !missingXing.length ? `${rf.xing}姓${TWIN_SAY[ran.form.gender]}：没有配出成对的` : pz.length ? `${rf.xing}姓${rf.gender ? `${rf.gender}孩` : ''}：配好 ${pz.length} 个名字` : nw?.left ? `带「${nw.zi}」字的没有配上` : missingXing.length ? `「${missingXing.join('、')}」姓：笔画查不到` : `${rf.xing}姓${rf.len === '1' ? '单名' : '两字名'}：暂时没有合适的`;
    const sayNo = nw?.left ? `不是没有名字：笔画、读音合适的名字里，没有带「${nw.zi}」字的。去掉「${nw.zi}」，能配出 ${nw.left} 个。一定要用这个字的，把想好的名字整个填在「名」里，看读音和字义。` : missingXing.length ? `「${missingXing.join('、')}」${theseZi(missingXing.length)}的笔画查不到，配不了名字；可以先按读音、字义自己挑。` : `这个姓配${rf.len === '1' ? '单名' : '两个字的名字'}，找不到三才不凶、读音又顺的${rf.len === '1' ? '，可以改成两个字的名字再试' : '；可以改成单名再试，或者填上自己喜欢的名字，看读音和字义'}。`;
    const yinRow = mute.length ? <>看不了<small>{tidy(`「${mute.join('、')}」的读音查不到，连起来顺不顺口不好说`)}</small></> /* 读音都没有，不说「顺口」（iPhone 实拍 App-42）；只是笔画查不到的照常评（f33-23） */ : <>{yin.length ? <span className="dj-heed">可斟酌</span> /* 和合婚「要留意」同一个提醒色：说的是要留心，不用平常的字色 */ : '顺口'}{yin.length > 0 && <small>{tidy([yin.join('。'), !putonghua && '（按普通话说的；用粤语、闽南语叫名字的，不必因此改名）'])}</small>}</>;
    // 「；」跟在前一条末尾，不落到行首；前一条在繁体界面藏起的（规范简化字那句），分号跟着藏
    const yongRow = <>{yong.length ? <span className="dj-heed">可斟酌</span> : '没问题'}{yong.length > 0 && <small>{yong.map((x, i) => { const at = x.indexOf('规范简化字「') + 5, [a, b] = at > 4 ? [x.slice(0, at), x.slice(at)] : [x], end = i < yong.length - 1 ? '；' : ''; return <span key={i} className={b ? 'qm-dalu' : undefined}>{b ? a : tidy(a + end)}{b && <span data-nofan>{tidy(b + end)}</span>}</span>; })}</small>}</>;
    const ming = hasMing && (
      <>
        <Answer
          tone={!w ? 'ping' : plainOk ? undefined : bad || sancaiBad ? 'ping' : 'ji'}
          head={head}
          say={sancaiBad && !bad
            // 第十一轮 r23-5：两样合起来先说，不只报「都是吉数」；怎么取舍照两本起名书（下面「三才」一节）
            ? `笔画数${allJi ? '都吉' : '不凶'}，三才（这三个数的五行搭配）配得不好，书里算${sc!.grade}。有两本起名书说三才不如笔画数要紧，不必为它改名。名字主要看意思、读音和字形。`
            : bad ? `名字好不好，主要看意思、读音和字形，不必为笔画改名。笔画上有 ${bad} 个数老书说不吉${sancaiBad ? '，三才也不好' : ''}。家里老人常看这个，所以列出来，信不信由你。` : '笔画算法只作参考，名字好不好，主要看意思、读音和字形。'}
          rows={[
            // 第十轮 p23-11：最想看的是字义，放第一行
            ...(mingIdx.some((i) => data.ziyi[ents[i]?.z ?? chars[i]]) ? [['字义', <>{mingIdx.filter((i) => data.ziyi[ents[i]?.z ?? chars[i]]).map((i) => <span key={i} style={{ display: 'block' }}>{tidy(`${chars[i]}：${data.ziyi[ents[i]?.z ?? chars[i]]}`)}</span>)}</>] as [ReactNode, ReactNode]] : []),
            ['读音', yinRow],
            ['用字', yongRow],
            ...(wxRow ? [wxRow] : []),
            ...(w ? [['笔画吉凶', <>{bad ? `${bad} 个数可斟酌` : allJi ? '三个数都吉' : '没有凶数'}<small>{tidy(GE.filter((g) => g.k !== 'tian' && g.k !== 'wai').map((g) => `${g.name} ${w[g.k]}（${grade(w[g.k])}）`).join('、'))}</small></>] as [ReactNode, ReactNode]] : []),
            ...(sc && w ? [['三才', <>{sancaiBad ? `配得不好，书里算${sc.grade}` : sc.grade /* 名字的事不上提醒色（D-0047 第 60 条），也不单摆一个「凶」字 */}<small>{tidy(`另一种算法，和上面的笔画数分开看。${((x) => `${x}${/克/.test(x) && /吉/.test(sc.grade) ? '；带一点相克，书里这一组仍算吉' : ''}`)(sancaiSmall(w)) /* 盲审七 y37f-7 */}`)}</small></>] as [ReactNode, ReactNode]] : []),
          ]}
        />
        {notes.map((x) => <p key={x} className="dj-scope">{tidy(x)}</p>)}
        {/* 设计复审 g4-31：两条只是教点按钮（收藏、展开配名），换成一条能照着做的事 */}
        <Todo items={[
          ...(mineFav ? [tidy('和家人一起把两三个名字念一念、写一写，再比较。')] : []),
          ...kidTodo,
        ]} />
        {mineFav && (
          <div className="dj-share no-print">
            <button type="button" aria-pressed={isFav(mineFav.name)} onClick={() => toggleFav(mineFav.name, () => mineFav, rf.gender as '男' | '女' | '')}>{isFav(mineFav.name) ? '已收藏' : '收藏'}</button>
            <button type="button" onClick={() => shareCard({ tool: '起名', big: mineFav.name, sub: mineFav.mark, lines: [...mineFav.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`), `总的看：${head.split('：')[1]}${/可斟酌$/.test(head) ? `，在${[(bad > 0 || sancaiBad) && '笔画', putonghua && yin.length > 0 && '读音', yong.length > 0 && '用字'].filter(Boolean).join('、')}上` : ''}`] /* 发给家里人先看字义；怎么算的在页面上和复制的字里 */, file: `起名-${mineFav.name}`, qr: { url: friendUrl(), caption: '扫码也试一个' } })}>分享图片</button>
            <button type="button" onClick={async () => setShared(await copyWords([`起名：${mineFav.name}（${mineFav.mark}）`, verdict, `人格 ${mineFav.ren}、地格 ${mineFav.di}、总格 ${mineFav.zong}，三才${mineFav.sancai}`, `（${CARD_NOTE}）` /* 和分享图底同一句 */, friendUrl()].join('\n')))}>复制文字</button>
            {shared && <span role={toldAs(shared)}>{shared}</span>}
          </div>
        )}
        <section>
          {/* 窄屏超大字会折行：只在顿号后面折，不把「笔画」拆成两行 */}
          <h3 className="dj-h">{['每个字的读音、', '笔画、', '五行和字义'].map((x) => <span key={x} className="alm-nw">{x}</span>)}</h3>
          <ul className="qm-zis">
            {/* 几个字的繁体都和填的一样（李浩然），就不写「繁体」那一行 */}
            {chars.map((c, i) => {
              const e = ents[i];
              const wx = ziWx(i);
              const yi = i >= fu ? data.ziyi[e?.z ?? c] : undefined; // 字义表按简体收字
              return (
                <li key={i}>
                  <b>{tidy(c)}</b>
                  <span className="qm-py">{mute.includes(c) ? '读音查不到' : py.mark[i]}{fu > 0 && ' '}{fu > 0 && <span className="dj-cell-src">{i < fu ? '姓' : '名'}</span>}</span>
                  {e && (multiFan(c, e) || fanOf(c, e) !== c) && (
                    <span>
                      {'繁体 '}
                      {/* 第四轮 I-16：只在简体字真有两种以上繁体写法时给选；填的就是繁体（黃、詠）或只有一种的，直接写 */}
                      {multiFan(c, e) && !(i < fu && c === '苏') ? (
                        <select value={fan[i] ?? e.fan} onChange={(ev) => setFan({ ...fan, [i]: ev.target.value })} aria-label={`「${c}」的繁体`}>
                          {/* 字库（Unihan）把简体本字也列作一种繁体写法（如「刘」「劉」），标明「不变」 */}
                          {/* 第五轮 I-27（w3）：姓先列常用的繁体（苏→蘇），不列「囌」这种只作别义的写法 */}
                          {e.fan_all!.filter((x) => x.z !== e.z && !(i < fu && x.z === '囌')).sort((a, b) => (i < fu ? Number(b.z === e.fan) - Number(a.z === e.fan) : 0)).map((x) => <option key={x.z} value={x.z}>{x.z}</option>)}
                        </select>
                      ) : fanOf(c, e)}
                    </span>
                  )}
                  {e ? <span>{strokes[i]} 画</span> : <span>{tidy('笔画查不到')}</span>}
                  {e && wx && <span>五行属{wx}</span>}
                  {i >= fu && yi && <span className="qm-yi"><Bits>{yi}</Bits></span> /* 设计复审 g4：查不到字义不再印「字义请查字典」占位 */}
                </li>
              );
            })}
          </ul>
          {chars.some((c, i) => multiFan(c, ents[i])) && <p className="dj-lead">{tidy("有的简体字对应几个繁体字，笔画不同，请按名字里的意思选对繁体。")}</p>}
          {(() => {
            // 粤语拼音与香港证件拼法参考（第三轮 I-20②）：字库没有粤语读音的字就不显示
            // 台湾（时区或浏览器语言）给注音与台湾护照拼法，不给粤拼、香港证件拼法（第七轮 K10，x20）
            if (tw) return py.mark.length === chars.length ? <p className="dj-lead qm-yue">{tidy([twLine(py.mark), "（台湾护照外文姓名也可用汉语拼音、通用拼音等，以外交部领事事务局登记为准）。"])}</p> : null;
            const all = chars.map((c, i) => data.yue[ents[i]?.z ?? c]);
            if (all.some((x) => !x)) return null;
            const yue = all.map((x) => x.split(' ')[0]);
            const multi = all.some((x) => x.includes(' '));
            return <p className="dj-lead qm-yue">{tidy([<b>粤语拼音</b>, "：", yue.join(' '), "；", <b>{tidy("香港证件拼法参考")}</b>, "：", yue.map(hkSpell).join(' '), "（港府拼法没有统一规则，以入境处登记为准", multi ? '；有多音字，请自己确认读法' : '', "）。"])}</p>;
          })()}
          <p className="dj-lead">{tidy("多音字、姓的读法（如「单」作姓读 shàn）请自己确认。")}</p>
          {/* D-0047：笔画第一次出现的地方说一句，免得和手写的笔画对不上以为算错 */}
          <p className="dj-lead">{tidy(KX_SAY)}</p>
        </section>
      </>
    );
    const suggest = !hasMing && (
      <>
        <Answer
          tone={pz.length || ran.pairs?.length ? 'ji' : 'ping'}
          head={head}
          say={ran.pairs?.length ? '每对共用一个字，另一个字音不撞，喊起来分得清；笔画算法也都算吉利。' : ran.pairs && !missingXing.length ? (want0 ? `带「${want0}」字的没有成对的，去掉或换一个「想要的字」再看。` : '可以分别选男孩、女孩各配一份名单，自己挑两个配。') : pz.length ? `${pz.length > 1 ? '这些名字按起名书的笔画算法都算' : '这个名字按起名书的笔画算法算'}吉利，也顺口${pz.length > 1 && que.some((q) => pz.some((p) => p.wx.includes(q))) ? `；字里带${que.join('、')}的排在前面` : ''}。` : sayNo}
          rows={[
            // 来起名的先看到名字：前三个直接写在结论卡里，全部的在下面
            ...(ran.pairs?.length ? [['先看几对', <>{ran.pairs.slice(0, 3).map((x) => <span key={x.a.ming + x.b.ming} style={{ display: 'block' }}>{tidy(`${rf.xing}${x.a.show}、${rf.xing}${x.b.show}`)}</span>)}</>] as [ReactNode, ReactNode]] : pz.length ? [[pz.length > 3 ? '先看三个' : '名字', tidy(pz.slice(0, 3).map((p) => rf.xing + p.show).join('、'))] as [ReactNode, ReactNode]] : []),
            ...(wxRow ? [wxRow, ...(sxr ? [['生肖', ((gz) => ((y) => y ? <>{`属${sxr}`}<small>{tidy(lichunSay(rf.date, gz!, y))}</small></> : `属${sxr}`)(otherYear(rf.date, gz)))(gzOf(rf.date, rf.time))] as [ReactNode, ReactNode]] : [])] : []),
          ]}
        />
        {!trial?.spent && <p className="alm-place-pick no-print" role="group" aria-label="换着看">{([['男', '男孩'], ['女', '女孩'], ['都', '都看'], ['龙凤', '龙凤胎']] as const).map(([g, t]) => <button key={g} type="button" aria-pressed={ran.form.gender === g} disabled={busy} onClick={() => run({ gender: g })}>{t}</button>)}</p>}
        {nw && nw.left > 0 && !trial?.spent && <p className="dj-share no-print"><button type="button" style={WIDE} disabled={busy} onClick={() => run({ want: '' })}>去掉「{nw.zi}」，看 {nw.left} 个名字</button></p>}
        {notes.map((x) => <p key={x} className="dj-scope">{tidy(x)}</p>)}
        {pairList && <section><h3 className="dj-h">成对的名字</h3>{pairList}</section>}
        {pz.length > 0 && (
          <section>
            <h3 className="dj-h">帮你配名字</h3>
            <p className="dj-lead">{tidy(`${rf.xing}姓${rf.gender ? `${rf.gender}孩` : '，不分男女'}，名取${rf.len === '1' ? '一' : '两'}个字`)}</p>
            {pzList}
          </section>
        )}
        <Todo items={[
          ...(pz.length || ran.pairs?.length ? [tidy('点「细看」，看每个字的读音、笔画和字义。'), tidy('喜欢的点「收藏」，最多留 12 个，按男孩、女孩分开比较。')] : []),
          ...kidTodo,
        ]} />
      </>
    );
    res = (
      <>
        {ran.form.date !== due && <Spend input={{ ...rf, gender: ran.form.gender, ...(ran.fromList ? { ming: '' } : {}) }} /* 从名单点进一个名字的，留的是那份名单 */ />}
        {hasMing && ran.fromList && from.current && <p className="qm-back no-print"><button type="button" onClick={() => history.back()}>‹ 回到{TWIN[ran.form.gender] ? '名单' : ` ${pz.length} 个名字`}</button></p>}
        {ming}
        {suggest}
        {w && (
          <More title="五格每一格的数和书里的说法">
            <p>{tidy('《姓名判断术批判》认为凭笔画断吉凶没有根据，断语看看就好。把名字的笔画按固定方法加成五个数，每个数各有吉凶和五行（看个位：1、2 木，3、4 火，5、6 土，7、8 金，9、0 水）。人格、地格、总格最要紧。吉凶和断语按《五行起名详解》。')}</p>
            {chars.length === 4 && fu === 1 && <p>{tidy('四个字的名字，按《五行起名详解》的做法：前两个字当姓、后两个字当名来算。')}</p>}
            <ul className="qm-ge">
              {GE.map((g) => {
                const n = w[g.k];
                const gr = grade(n);
                return (
                  <li key={g.k} className={GRADE_CLASS[gr]}>
                    <p className="qm-ge-head"><b>{tidy(g.name)}</b><span className="qm-num">{n}</span><span>属{wxOfNum(n)}</span><em>{gr}</em></p>
                    <p className="qm-ge-say">{tidy(g.say)}</p>
                    <p>{tidy(["书中说这个数：", data.baihua[String(norm81(n))]])}</p>
                  </li>
                );
              })}
            </ul>
            {w94 && (w94.ren !== w.ren || w94.di !== w.di) && (
              <p>{tidy(`另一部书《宝宝起名实用宝典》对四字名另有算法：人格 ${w94.ren}（${grade(w94.ren)}）、地格 ${w94.di}（${grade(w94.di)}）、外格 ${w94.wai}（${grade(w94.wai)}）。`)}</p>
            )}
            {sc && (
              <>
                <h4 className="dj-h4">三才：{sc.grade}</h4>
                <p>{tidy(`三才是把祖上（天格）、本人（人格）、前运（地格）的五行连起来看，相生的顺、相克的不顺；《五行起名详解》《宝宝起名实用宝典》认为它不如人格、地格、总格要紧。按${sc.src}${sc.say ? `，书中说：${sc.say}` : ''}。${sc.alt ? `${sc.alt}。` : ''}`)}</p>
              </>
            )}
            <p>{tidy('笔画按起名书的规矩：用繁体字，偏旁按本字算，如「氵」按「水」算 4 画、「艹」按「艸」算 6 画；一到十按数目算。字的五行按《易经与起名》；这部书没收的字按《五行起名详解》，先看偏旁，偏旁定不了再看读音。《易经与起名》大体按读音（声母）定五行，和常见网站按偏旁、字义定的常不一样：比如「李」常说属木（木子李），按读音算作火。')}</p>
          </More>
        )}
        {bazi && (
          <More title="按出生时间看五行">
            {/* 第六轮 I-10：填的是还没到的日子（预产期），说清只作参考、生了以后按真实生日再算；靠近交节的，月柱会变 */}
            {rf.date > nowParts().date && <p>{tidy([<b>这是预产期</b>, "：按预产期排的八字只作参考，预产期不等于生日，生了以后请按真实的出生日期、时刻再算一次。", jieNear(rf.date)])}</p>}
            <p>{tidy(["出生时间排出「", bazi.pillars.join(' '), "」", bazi.withTime ? '' : '（年、月、日三柱）' /* 推算 C2：没填时刻上面提示框已说 */, "，数每个字的五行："])}</p>
            {bazi.withTime && !bjSay && <p>{tidy('这里照出生当地的钟点排，不换成北京时间。在国外出生的，八字合婚会换成北京时间排，两处可能不一样。')}</p>}
            {bazi.withTime && rf.time >= '23:00' && <p>{tidy(LATE_ZI)}</p>}
            <p className="qm-wx">{tidy(WX5.map((x) => <span key={x} className={bazi.count[x] === 0 ? 'is-que' : ''}>{x} {bazi.count[x]}</span>))}</p>
            {que.length ? (
              <p>{tidy([queSay, que.join('、'), "。起名书的做法是用名字补上：用五行属", que.join('、'), "的字（靠字补），或让人格、地格、总格属", que.join('、'), "（靠格补）。配名字时，能补上的排在前面。"])}</p>
            ) : (
              <p>{tidy('五行都有，不缺。《五行起名详解》《宝宝起名实用宝典》的例子说，五行齐全又平衡的不必专门补，笔画数吉利就好；两书还要看日主（出生那天的天干）强弱，偏强偏弱的另有补法，请懂行的先生看完整八字。')}</p>
            )}
          </More>
        )}
        {sxParts.length > 0 && (
          <More title={`按生肖用字（属${sxr}）`}>
            {isLichunDay(rf.date) && !okTime(rf.time) && <p>{tidy(LICHUN_NOTE('孩子'))}</p>}
            <p>{tidy(["起名书里说属", sxr, "的，宜用含下面这些部件的字："])}</p>
            <ul className="dj-steps">{sxParts.map((p) => <li key={p.book}>{tidy([p.book, "：", p.parts])}</li>)}</ul>
            <p>{tidy('生肖用字只看出生年，可作参考；《宝宝起名实用宝典》的作者也说，应以出生时间的五行为主。')}</p>
          </More>
        )}
        {hasMing && !ran.fromList && (
          <More title={pz.length ? `${rf.xing}姓的配名（${pz.length} 个）` : `${rf.xing}姓的配名`}>
            {pz.length ? <>{pzList}{pickHow}</> : <p>{tidy(sayNo)}</p>}
          </More>
        )}
        {!hasMing && (pz.length > 0 || !!ran.pairs?.length) && <More title="名字是怎么挑的">{pickHow}</More>}
        {combos.length > 0 && (() => {
          // 自己挑字的建议（创始人 2026-12-07：建议笔画、偏旁、五行，多方考虑）：笔画组合按三才、天格外格排，每组举出可用的字
          const xs = strokes.slice(0, fu);
          // 和姓同一个声母的字不举（第二轮试用「陈婵」「刘柳」）
          const xingIni = new Set(py.num.slice(0, fu).map(iniOf).filter(Boolean));
          const eg = (n: number) => ran.pool.filter((p) => p.n === n && !xingIni.has(iniOf(p.py))).sort((a, b) => Number(que.includes(b.wx)) - Number(que.includes(a.wx))).slice(0, 6);
          const rankC = combos
            .map((c) => {
              const w2 = wuge(xs, c)!;
              const sc = sancaiOf(w2, data.sancai);
              // 每个位置都有可选的字的排前，再看三才、天格外格
              return { c, sc, r: SANCAI_RANK[sc.grade] ?? 0, k: (c.every((n) => eg(n).length) ? 100 : 0) + (SANCAI_RANK[sc.grade] ?? 0) * 10 + [w2.tian, w2.wai].filter((n) => gradeOf(n, data.t81) === '吉').length };
            })
            .filter((x) => x.r > SANCAI_RANK.半凶) // 三才凶、半凶的笔画不建议
            .sort((a, b) => b.k - a.k)
            .slice(0, 6);
          if (!rankC.length) return null;
          const RAD: Record<string, string> = { 木: '木、艹（草字头）', 火: '火、日', 土: '土、山', 金: '金（钅）、刀', 水: '氵（三点水）、雨' };
          return (
            <More title="自己挑字的建议：笔画、五行、偏旁、读音">
              <p>{tidy([<b>一、笔画</b>, "：名的", rf.len === '1' ? '这个字' : '两个字', "按下面的笔画挑（按康熙字典的繁体字来数，偏旁还原成本字，和平时手写的笔画数不一样是正常的），人格、地格、总格三个数都吉，越靠前三才越好。"])}</p>
              <ul className="qm-advice">
                {rankC.map(({ c, sc }) => (
                  <li key={c.join('-')}>
                    <p><b>{tidy(c.map((n, i) => `${rf.len === '1' ? '' : i === 0 ? '第一字 ' : '第二字 '}${n} 画`).join('，'))}</b><span className="qm-sc-g">三才{sc.grade}</span></p>
                    {c.map((n, i) => {
                      const zs = eg(n);
                      // 推算 B7：标题和字标签分两栏，标签折行后和第一个标签对齐
                      return zs.length ? <div key={i} className="qm-eg qm-eg2"><b>{`${rf.len === '1' ? '' : i === 0 ? '第一字' : '第二字'}可选：`}</b><div>{zs.map((z) => <Fragment key={z.z}><span className={que.includes(z.wx) ? 'is-bu' : ''}>{z.z}<small>{tidy(["·", z.wx])}</small></span>{' '}</Fragment>)}</div></div> : null;
                    })}
                  </li>
                ))}
              </ul>
              <p>{tidy([<b>二、五行与偏旁</b>, "：", que.length ? `${partial ? '出生年月日里没有' : '出生时间里缺'}${que.join('、')}，名字里最好有五行属${que.join('、')}的字；常见偏旁是${que.map((q) => RAD[q]).join('；')}。上面标了颜色的字就是能补上的。` : bazi ? '已知的生辰里五行都有，可以按喜欢的字义挑。' : '填上出生日期，还能按五行挑字。'])}</p>
              <p>{tidy([<b>三、读音</b>, "：名的声调最好和姓不同，三个字不要同一个声调；最后一个字最好响亮（如 ang、ong、an、ing 这类韵），不用第三声；避开和姓声母相同的字。（《起名指南》）"])}</p>
              <p>{tidy([<b>四、字义</b>, "：挑意思好、好认好写、不生僻的字；男孩女孩用字各有习惯，太硬或太柔的字不要配在一起。"])}</p>
            </More>
          );
        })()}
      </>
    );
  }
  // 收藏的名字不必先点「测算」才看得到（第四轮 I-50）：字表取到了就列
  const favGrade = (n: number) => (data && data !== 'net' ? gradeOf(n, data.t81) : '');
  const favSec = fav.length > 0 && data && data !== 'net' && (
          <section className="pro-card qm-fav" id="qm-fav" tabIndex={-1}>
            <h3>收藏的名字<small>{tidy(`${stays('home')}，最多 12 个`)}</small></h3>
            {/* 第十轮 p23-2：原来是六列的表，手机上错位、对不上谁是谁——一个名字一张卡 */}
            {/* 第十一轮 r23-8：按男孩、女孩分开放，两个孩子好比 */}
            <div className="qm-two">
            {([['男', '男孩'], ['女', '女孩'], ['', '都行']] as const).map(([g, t]) => { const l = fav.filter((f) => (f.sex ?? '') === g); return l.length > 0 && (
            <div key={t}>
            {fav.some((f) => f.sex) && <h4 className="dj-h4">{t}</h4>}
            <ul className="qm-cards">
              {l.map((f) => (
                <li key={f.name}>
                  <p className="qm-pz-name"><b>{tidy(f.name)}</b><span>{f.mark}</span></p>
                  <dl>
                    <dt>字义</dt><dd>{tidy(f.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('；') || '—')}</dd>
                    <dt>五行</dt><dd>{tidy(`${f.zis.map((z) => `${z.z}${z.wx}`).join('、')}${f.bu ? `；${f.born ? `按${cnDate(f.born)}出生算，` /* 按预产期收藏的，生下来日子变了，五行也跟着变（盲审七 y12f-5） */ : ''}${f.bu}` : ''}`)}</dd>
                    <dt>笔画</dt><dd>{tidy(`${f.zis.map((z) => z.n).join('、')} 画；${[f.ren, f.di, f.zong].every((n) => favGrade(n) === '吉') ? '三个数都吉' : `人格${favGrade(f.ren)}、地格${favGrade(f.di)}、总格${favGrade(f.zong)}`}，三才${f.sancai}`)}</dd>
                  </dl>
                  <button type="button" className="qm-cmp-del no-print" aria-label={`去掉 ${f.name}`} onClick={() => saveFav(fav.filter((x) => x.name !== f.name))}>去掉</button>
                </li>
              ))}
            </ul>
            </div>
            ); })}
            </div>
            <div className="dj-share no-print">
              <button type="button" onClick={() => shareCard({ tool: '起名 · 收藏的名字', list: true, big: fav.map((f) => f.name).join('  '), lines: fav.map((f) => `${f.name}（${f.mark}）：人格 ${f.ren}、地格 ${f.di}、总格 ${f.zong}，三才${f.sancai}${f.zis.some((z) => z.yi) ? `；${f.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('，')}` : ''}`), file: '起名-收藏', qr: { url: friendUrl(), caption: '扫码也试一个' } })}>分享图片</button>
              <button type="button" onClick={async () => setFavCopied(await copyWords(['起名 · 收藏的名字', ...fav.map((f) => `${f.name}（${f.mark}）：人格 ${f.ren}、地格 ${f.di}、总格 ${f.zong}，三才${f.sancai}${f.zis.some((z) => z.yi) ? `；${f.zis.filter((z) => z.yi).map((z) => `${z.z}：${z.yi}`).join('，')}` : ''}` /* 字义和图上一样带着（盲审五 w58f-15） */), `（${CARD_NOTE}）` /* 和分享图底同一句 */, friendUrl()].join('\n')))}>复制文字</button>
              {favCopied && <span role="status">{favCopied}</span>}
            </div>
            <KeepNote line />
          </section>
        
  );
  const sx = got ? shengxiaoOf(form.date, form.time) : '';
  return (
    <div className="dj-tool qm-tool">
      {friend && <p className="alm-state" role="note">{tidy('朋友在这里给孩子起了名，你也可以试一个。')}</p>}
      <Form
        title="名字"
        onRun={() => run()}
        busy={busy}
        busyLabel={ready ? undefined : '正在取字…'}
        stale={stale}
        sum={ran && data !== 'net' && (ran.form.ming ? `看「${ran.form.xing}${ran.form.ming}」` : [`${ran.form.xing}姓`, { 男: '男孩', 女: '女孩', 都: '不分男女', ...TWIN_SAY }[ran.form.gender], ran.form.len === '1' && '单名', ran.form.want && `想要「${ran.form.want}」`, ran.form.avoid && `不要「${ran.form.avoid}」`, ran.form.date && (ran.form.date > nowParts().date ? `预产期${cnDate(ran.form.date)}` : bornSum(ran.form.date, ran.form.time))].filter(Boolean).join('，'))}
        note={onlyHere('姓名和生日', '收藏的名字')}
      >
        <Bad at={at('xing')}><Say who /* 不限字数：长了只说「姓请填一个或两个汉字」一句（盲审六 x29m-6） */ value={form.xing} onValue={(xing) => set({ xing })}>{(box, help) => <><label>姓<input {...box} placeholder="如：张、欧阳" /></label>{help}</>}</Say></Bad>
        <Bad at={at('ming')}><Say who max={6} value={form.ming} onValue={(ming) => set({ ming })}>{(box, help) => <><label>名（选填）<Hint>想要起名的，这里空着；想看现成的名字，填上。</Hint><input {...box} placeholder="如：浩然" /></label>{help}</>}</Say></Bad>
        <div className="dj-2col pro-wide">
        <Bad at={at('gender')}><label>男孩还是女孩
          <select value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
            <option value="" data-ask>请选择</option>
            <option value="男">男孩</option>
            <option value="女">女孩</option>
            <option value="都">还不知道</option>
            <option value="龙凤">龙凤胎</option>
            <option value="双男">双胞胎男孩</option>
            <option value="双女">双胞胎女孩</option>
          </select>
        </label></Bad>
        <label>名取几个字
          <select value={TWIN[form.gender] ? '2' : [...form.ming.trim()].length > 2 ? '3' : lenOf({ ...form, ming: form.ming.trim() })} disabled={!!TWIN[form.gender] || !!form.ming.trim()} onChange={(e) => set({ len: e.target.value })}>
            <option value="2">两个字</option>
            <option value="1">一个字</option>
            {[...form.ming.trim()].length > 2 && <option value="3">三个字</option>}
          </select>
        </label>
        </div>
        <Bad at={at('date')}><BirthInput label="出生日期（选填）" note="生肖按立春分，立春前出生的算上一年的生肖。" value={form.date} onChange={(v) => set({ date: v })} extra={sx ? shuExtra(form.date, gzOf(form.date, form.time)) /* 正月初一前后的说清按立春算（盲审六 x28m-3） */ : ''} /></Bad>
        {/* 存了几套「我家」：可以切到有孩子的那一套（第四轮 I-51） */}
        <SetPick />
        {/* 「我家」填了孩子生日：一键带入（D-0019 第 13 条） */}
        {/* 2026-12-16：哪一套有孩子的生日就一直留这一行，切到没有孩子的那套时按钮变灰，下面不跳 */}
        {store.sets.some((x) => x.kids?.some((k) => k.birth)) && <p className="dj-share pro-wide">{tidy(jia.kids?.some((k) => k.birth) ? jia.kids.filter((k) => k.birth).map((k) => <button key={k.name + k.birth} type="button" style={WIDE} onClick={() => set({ date: k.birth, gender: (!TWIN[form.gender] && k.sex) || form.gender /* 没填性别的、选了龙凤胎双胞胎的，不动他自己选的（r13-B5、盲审六 x12m-3） */, time: k.time ?? '' })}>用{k.name}的生日{(k.sex && !TWIN[form.gender]) || k.time ? `（含${[k.sex && !TWIN[form.gender] && '性别', k.time && '时刻'].filter(Boolean).join('、')}）` : ''}</button>) : <button type="button" style={WIDE} disabled>这一套没有填孩子的生日</button>)}</p>}
        <label>出生时刻（选填）<Hint>{`不清楚可以留空，填了更准。在国外出生的，照当地钟点填。${TWIN[form.gender] ? '两个不同时辰的，填大的那个，名字都按它配。' : ''}`}</Hint><DateBox type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /><TimeZh t={form.time} /></label>
        <BadTime t={form.time} /><FastNote d={form.date} t={form.time} onFix={(date, time) => set({ date, time })} />
        {isLichunDay(form.date) && !form.time && <p className="dj-lead pro-wide">{tidy(LICHUN_NOTE('孩子'))}</p>}
        {/* 第十轮 p23-10：跟哥哥姐姐用同一个字、避开长辈的字 */}
        <Bad at={at('want')}><Say max={10} value={form.want ?? ''} onValue={(want) => set({ want })}>{(box, help) => <><label>想要的字（选填）<Hint>如跟姐姐用同一个字；填了几个字的，名字里用到一个就列出来。</Hint><input {...box} placeholder="如：安" /></label>{help}</>}</Say></Bad>
        <Bad at={at('avoid')}><Say max={20} value={form.avoid ?? ''} onValue={(avoid) => set({ avoid })}>{(box, help) => <><label>不要的字（选填）<Hint>如长辈名字里的字。</Hint><input {...box} placeholder="如：伟、芳" /></label>{help}</>}</Say></Bad>
      </Form>
      <Live say={live} />
      <div ref={resRef} tabIndex={-1} className="dj-result">
        {res}
      </div>
      {favSec}
    </div>
  );
}
