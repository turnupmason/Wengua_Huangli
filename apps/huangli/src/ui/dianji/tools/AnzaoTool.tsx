/**
 * 推算「安灶方位」：按年份、房子坐山、女主人生年，列《剋择讲义》《造命宗镜集》说的灶向、宅内各方吉凶、女主人食神与勿用日，另列厕所、仓库、牲畜栏方位。
 * 逻辑在 domain/anzao.ts；安灶的日子到「选日子 › 安灶」评定。
 */
import { onlyHere } from '../../../services/stays';
import { useState } from 'react';
import { tidy } from '../../tidy';
import { CompassGo } from '../../CompassGo';
import { gzOfYear, usePlace, useJia, yearGz, type Jia } from '../../../services/jia';
import { menXiang } from '../../../domain/almanacShared';
import { xiangOf } from '../../../domain/menshui';
import { JING_SHEN, TAIWEI, anzao, jingFang, type Anzao } from '../../../domain/anzao';
import { round, fangSay, Answer, AskFang, GONG8, More, PlanGrid, Tag, Todo, type Tone } from '../answer';
import { JIAZI, dayGz } from '../../../domain/ganzhi';
import { clientOf, loadCommissions } from '../../../domain/proBase';
import { lichunDay, lichunYear as zaoYear } from '../../../domain/lichun'; // 灶口朝哪边跟着立春年走
import { readLocal } from '../../../services/pickArgs';
import { ANIMALS, Bad, ShanPick, lastShan, Hint, Form, nowParts, Live, Spend, useBad, useDraft, useReplay, useReveal, useSaved, ShareBar, shiSay } from '../toolKit';
import { PickLink } from '../../PickLink';
import './Fang.css';

type F = { shan: string; place: string; nv: string; year: string };
const dirOf = (s: string) => menXiang(xiangOf(s)).dir;
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const cnY = (d: string) => `${d.slice(0, 4)}年${cn(d)}`;
/** 一串日子：连着三天以上的并成「1月19日到23日」（两书都忌的那五天总是连着）；跨到别的公历年时，头一个带上年份。 */
function cnDays(ds: string[], y0: string): string[] {
  const out: string[] = [];
  let y = y0.slice(0, 4);
  for (let i = 0; i < ds.length; i++) {
    let j = i;
    while (j + 1 < ds.length && addDay(ds[j], 1) === ds[j + 1]) j++;
    if (j - i < 2) j = i;
    const a = ds[i].slice(0, 4) !== y ? cnY(ds[i]) : cn(ds[i]);
    out.push(j > i ? `${a}到${ds[j].slice(0, 7) === ds[i].slice(0, 7) ? `${Number(ds[j].slice(8))}日` : cn(ds[j])}` : a);
    y = ds[j].slice(0, 4);
    i = j;
  }
  return out;
}
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const RING = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
/** 一串方位用顿号连起来，每个方位不从中间断开（窄屏大字号曾断成「东｜南」）。 */
const nw = (l: string[]) => l.map((x, i) => <span key={x} className="alm-nw">{x}{i < l.length - 1 ? '、' : ''}</span>);

/** 「我家」里女主人的生日：夫妻取妻子，单身女性取自己。 */
function nvYear(birth?: string, time?: string) {
  const gz = birth && yearGz(birth, time);
  if (!gz) return '';
  const y = Number(birth!.slice(0, 4));
  return String(gzOfYear(y) === gz ? y : y - 1);
}

/** 第十轮 p17-3：日课单里定了安灶的日子，年份就按它（灶口朝哪边每年轮换，照今年装就反了）。 */
export function zaoDay(today: string): string {
  const l = readLocal<{ choices?: Record<string, { date?: string }> }[]>('huangli.pro.v1');
  return (Array.isArray(l) ? l : []).map((c) => c?.choices?.anzao?.date ?? '').find((d) => d >= today) ?? '';
}
/** 那天是哪一家的单子（盲审六 x53m-11：三张单子都有安灶，没说取的是哪家的）。没写称呼的给空。 */
const zaoWho = (day: string): string => ((c) => (c && !c.home && clientOf(c) ? `${clientOf(c)}那张，` : ''))(loadCommissions().find((c) => c.choices.anzao?.date === day));
/** 「避开的日子」从哪天列起：单子上安灶定在这一年的，从那个月 1 号（第十轮 p17-N3：3 月装灶，列 1、2 月的没用）；别的从今天或那年立春（年份按立春换）。 */
export const avoidFrom = (year: string, today: string, ke: string) => [today, ke && String(zaoYear(ke)) === year ? `${ke.slice(0, 8)}01` : lichunDay(Number(year))].sort()[1];
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** 填了哪一年，就写那一年从哪天算起、哪几天的要填上一年，不叫人自己去查立春。没填满的给空。 */
const fromSay = (y: string, what: string) => (/^(19|20)\d\d$/.test(y) && y > '1900' ? `${y}年从${cn(lichunDay(Number(y)))}（立春）算起，那年1月到${cn(addDay(lichunDay(Number(y)), -1))}${what}的，填${Number(y) - 1}。` : '');

export default function AnzaoTool() {
  const [jia] = useJia();
  const [sel] = usePlace(jia, 'anzao'); // 第八轮 P2（k7-B2）：和选日子安灶一样，勾了「要搬进的新家」的默认新房
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const nv0 = jia.single ? (jia.sex === '女' ? nvYear(jia.birth, jia.time) : '') : jia.yet ? '' : nvYear(jia.nvBirth, jia.nvTime);
  const ke = zaoDay(nowParts().date);
  const [form, setForm] = useDraft<F>('anzao', useSaved<F>() ?? { shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', nv: nv0, year: String(zaoYear(ke || nowParts().date)) }, JSON.stringify([jia.name, start, ke]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Anzao | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    const bad = (k: string, m: string) => {
      setRes(null);
      fail(k, m);
    };
    const y = Number(form.year);
    const nv = Number(form.nv);
    if (!form.shan) return bad('shan', '先选房子大门朝向。');
    if (!(y >= 1901 && y <= 2099)) return bad('year', '年份请填 1901 到 2099 之间的公历年，如 2027。');
    if (form.nv && !(nv >= 1901 && nv <= 2099)) return bad('nv', '女主人出生年份请填四位数，如 1975；不知道可以空着。');
    if (form.nv && nv > Math.max(y, zaoYear(nowParts().date))) return bad('nv', '女主人出生年份比今年还晚，请核对。');
    ok();
    setRan(form);
    setRes(anzao(form.shan, y, form.nv ? gzOfYear(nv) : undefined));
  };
  useReplay(run);
  const z = res?.zhu;
  // 女主人只填了年份：按那年年中算，出生年一样（shortcut: 月日是凑的，选日子以后要用到月日时，这里改成填生日）
  const told: Jia = { ...(ran && ran.nv !== nv0 && ran.nv ? { ...(jia.single ? {} : jia), nvBirth: `${ran.nv}-07-01`, nvTime: undefined, nvTz: undefined } : jia), shan: ran?.shan, noHouse: undefined, places: undefined };
  return (
    <div className="dj-tool">
      <Form
        title="房子朝向和女主人" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="看灶位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && [`大门朝${menXiang(ran.shan).dir}`, ran.nv && `女主人${ran.nv}年出生`, `${ran.year}年安灶`].filter(Boolean).join('，')}
        note={onlyHere('朝向和出生年')}
      >
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name })}>{p.name}</button>)}
          </p>
        )}
        <ShanPick at={at('shan')} value={form.shan} onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '' })} />
        <Bad at={at('nv')}><label><span>{tidy('女主人出生年份（选填）')}</span><Hint>{`管做饭的那一位。${fromSay(form.nv, '出生') || '填好年份，这里写明1月、2月初出生的该填哪年。'}`}</Hint><input inputMode="numeric" maxLength={4} placeholder="如：1975" value={form.nv} onChange={(e) => set({ nv: e.target.value.replace(/\D/g, '') })} /></label></Bad>
        <Bad at={at('year')}><label>哪一年安灶<Hint>{ke && form.year === String(zaoYear(ke)) ? `日课单里${zaoWho(ke)}安灶定在${cnY(ke)}，${ke.startsWith(form.year) ? '先按这一年看' : `还没到立春，按${form.year}年看`}。` : fromSay(form.year, '装') || '填四位年份，如2027。'}</Hint><input inputMode="numeric" maxLength={4} value={form.year} onChange={(e) => set({ year: e.target.value.replace(/\D/g, '') })} /></label></Bad>
      </Form>
      <Live say={res ? '灶位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          // 每个山：落在哪几个吉名、凶名下。只吉的＝宜安灶，只凶的＝不宜，两样都有的＝两说、避开更稳妥
          const at = new Map<string, { good: string[]; bad: string[] }>();
          for (const f of res.fang) for (const c of f.shans) { const v = at.get(c) ?? { good: [], bad: [] }; (f.good ? v.good : v.bad).push(f.name); at.set(c, v); }
          const ring = RING.filter((c) => at.has(c));
          const goodOnly = ring.filter((c) => !at.get(c)!.bad.length);
          const badOnly = ring.filter((c) => !at.get(c)!.good.length);
          const words = (cs: string[]) => cs.map(dirOf).join('、');
          // 按八方说：一方三个位置里至少两个只吉（或只凶），这一方就算宜（不宜）
          const gongs = (cs: string[]) => GONG8.filter(([n, t]) => n && [...t].filter((c) => cs.includes(c)).length >= 2).map(([n]) => n);
          const goodG = round(gongs(goodOnly));
          // 一句话结论只列短的一边：宜放的方位，或其余要避开的方位（含两说的）
          const avoidG = round(GONG8.map(([n]) => n).filter((n) => n && !goodG.includes(n)));
          // 通读 A56：标题只说宜放哪几方（「避开西」会盖住西边偏南那格宜安灶）；灶口和灶位用分号隔开
          const sayGood = goodG.length > 0;
          // 第十一轮 r18-7：图里标「宜」、标题没列到的零散几格，也说一声
          const extra = goodOnly.filter((c) => !GONG8.some(([n, t]) => goodG.includes(n) && t.includes(c)));
          const kou = res.yang ? '西' : '南';
          // 看的是还没到的那一年：立春前装的还按上一年（每年轮换，就是另一边），挑日子别挑到前头去（盲审五 w28m-4）
          const turn = lichunDay(res.year), early = nowParts().date < turn, old = res.yang ? '南' : '西';
          const jing = jingFang(res.shan);
          const shen = jing.ok.filter((c) => JING_SHEN.includes(c));
          // 第十轮 p14-14：不让人拿干支去黄历上一天天对，直接列两个月里要避开的公历日子（食神冲日、冲她生肖的日子、两书说的五种日子）
          const from = avoidFrom(ran.year, nowParts().date, ke);
          const avoid = Array.from({ length: 60 }, (_, i) => addDay(from, i)).filter((d) => { const g = dayGz(d); return TAIWEI.includes(g) || (!!z && (g === z.chong || g[1] === z.zhiChong)); });
          const zaoSpot = (c: string): { tone: Tone; tag: string } | undefined => {
            const v = at.get(c);
            if (!v) return undefined;
            const both = v.good.length > 0 && v.bad.length > 0;
            return both ? { tone: 'ping', tag: '两说' } : v.good.length ? { tone: 'ji', tag: '宜' } /* 设计复审 g5：和「不宜」成对 */ : { tone: 'xiong', tag: '不宜' };
          };
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone="ji"
                head={`${ran.year}年安灶：灶口朝${kou}`}
                say={`${early ? `${cnY(turn)}（立春）起才算；在那以前装的，灶口朝${old}。` : ''}${String(zaoYear(nowParts().date)) === ran.year && !nowParts().date.startsWith(ran.year) ? `还没到立春（${cn(lichunDay(res.year + 1))}），眼下装灶还算${ran.year}年。` : ''}灶口朝哪边每年轮换；灶放哪一方只看房子朝向（${ran.place && ran.place !== '家' ? `「${ran.place}」` : ''}大门朝${menXiang(res.shan).dir}），不随年份变。`}
                rows={[
                  ['灶口朝哪', <>{`朝${kou}，灶背靠${res.yang ? '东' : '北'}`}<small>{tidy(["这是", <span className="alm-nw">{res.year}年</span>, "的讲究，管到", <span className="alm-nw">{cnY(addDay(lichunDay(res.year + 1), -1))}；</span>, <span className="alm-nw">{cn(lichunDay(res.year + 1))}立春起</span>, "朝", res.yang ? '南' : '西'])}</small><CompassGo title="罗盘" aims={[{ mark: '灶', name: '灶口朝的一边', at: kou, where: `正${kou}`, done: '灶口朝这边' }]}>{`打开罗盘找正${kou}`}</CompassGo></>],
                  ['灶放哪边', <>{nw(sayGood ? goodG : goodOnly.map(dirOf))}</>],
                  ['灶别放在', <>{nw(avoidG)}<small>{tidy(`${sayGood && extra.length ? `大多不宜，只有${words(extra)}这 ${extra.length} 小段可以` : '大多不宜，有的地方宜忌不一'}；在下面点一下方位看`) /* r18-7 */}</small></>],
                  // 2026-12-16 小白通读：「乙卯日、酉日」说清是黄历上每天标的干支
                  ['避开的日子', <>{nw(cnDays(avoid, nowParts().date))}<small>{tidy(`从${from.slice(0, 4) === nowParts().date.slice(0, 4) ? cn(from) : cnY(from)}起两个月里的${z ? '，含冲女主人的日子' : '；填上女主人出生年，还能列出冲她的日子'}`)}</small></>],
                ]}
              />
              <Todo
                items={[
                  '灶已经装在不宜那一边的，照常做饭；等下次翻修厨房，再挪到宜的一边。', // 余项 9：结果不好也有出路
                  ke && ran.year !== String(zaoYear(ke)) ? `日课单里${zaoWho(ke)}安灶定在${cnY(ke)}，灶口要按${zaoYear(ke)}年的看：点最上面的「改」，年份填${zaoYear(ke)}。` : `灶口朝哪边每年轮换：不在${ran.year}年装的，点最上面的「改」，换成装灶那一年再看。`,
                  <>哪天安灶，{early && `挑${cn(turn)}以后的：`}<PickLink id="anzao" from="安灶方位" told={told} className="dj-inline" href={`#/pick?e=anzao${early ? `&m=${turn.slice(0, 7)}` : ''}`}>去挑安灶的日子</PickLink>{z ? '，避开上面那几天。' : '。'}</> /* 设计复审 g5-19：链接说去做什么，不写「选日子 › 安灶」界面路径 */,
                ]}
              />
              <ShareBar key={`s${JSON.stringify(ran)}`} tool="安灶方位" path="anzao" big={`${ran.year}年安灶：灶口朝${kou}`} lines={[`大门朝${menXiang(res.shan).dir}，灶口朝${kou}${early ? `从${cnY(turn)}` : ''}管到${cnY(addDay(lichunDay(res.year + 1), -1))}`, sayGood ? `灶宜放在：${goodG.join('、')}` : `宜放的方位：${words(goodOnly)}`, ...(sayGood ? [`灶别放在：${avoidG.join('、')}`] : []), ((ds) => `避开的日子：${ds.length > 3 ? `${ds.slice(0, 3).join('、')}等 ${avoid.length} 天` : ds.join('、')}`)(cnDays(avoid, nowParts().date)) /* 图上一条最多两行（D-0047 第 53 条）：日子多的只列头三段，说明一共几天，全的在页面上 */]} />
              <AskFang ask="灶（或打算放灶的地方）在哪一边？" spot={zaoSpot} tell={(d, spot) => { const r = fangSay(d, spot); return r.tag.includes('两说') ? { ...r, tag: '说法不一', say: `${r.say}避开更稳妥。` } : r; }} />
              <More title="整张方位图">
                <PlanGrid
                  caption="屋里各方位宜不宜安灶"
                  center={<>房子正中<br />大门朝<span className="alm-nw">{menXiang(res.shan).dir}</span></>}
                  spot={zaoSpot}
                />
                <ul className="fz-key k3">
                  <li><Tag tone="ji">宜</Tag><span>{tidy("宜安灶：灶放在这里好")}</span></li>
                  <li><Tag tone="xiong">不宜</Tag><span>{tidy("不宜安灶：灶不放这里")}</span></li>
                  {ring.length > goodOnly.length + badOnly.length && <li><Tag tone="ping">两说</Tag><span>{tidy("吉、凶两种说法都有，避开更稳妥")}</span></li>}
                </ul>
              </More>
              <More title="灶口为什么朝这边">
                <p>{tidy(`老书按年份分：子、寅、辰、午、申、戌年灶口朝西、灶背靠东，其余年份灶口朝南、灶背靠北。${ran.year}年是${res.yearGz}年，所以朝${kou}。也有书说灶口朝西南也好。`)}</p>
              </More>
              {z && (
                <More title="为什么避开这几天（女主人）">
                  <p>{tidy(`古书说灶以女主人（管做饭的人）为主。女主人${z.gz}年生，属${ANIMALS[ZHI.indexOf(z.gz[1])]}。`)}</p>
                  <p>{tidy(`《剋择讲义》：按她的出生年推出「食神」（管饮食的吉星，书里叫遁真食神），是${z.dun}；和它相冲的${z.chong}日不安灶。往后三次${z.chong}日：${cnDays([0, 60, 120].map((n) => addDay(from, ((JIAZI.indexOf(z.chong) - JIAZI.indexOf(dayGz(from)) + 60) % 60) + n)), nowParts().date).join('、')}（每 60 天一次）。`)}</p>
                  <p>{tidy(`书上又说，冲她生肖的日子、时辰也不用：${z.zhiChong}日（生肖属${ANIMALS[ZHI.indexOf(z.zhiChong)]}的日子）、${shiSay(z.zhiChong)}。`)}</p>
                  {/* 2026-12-17：《宗镜》说的好日子正好是冲她生肖的日子时，说清听哪一说（原来上面说避开、这里说好，前后打架） */}
                  <p>{tidy(z.lu === z.zhiChong ? `《造命宗镜集》另说逢${z.lu}日、${z.lu}时安灶好；可${z.lu}正好冲她的生肖，两说相反，这里按避开算，稳妥些。` : `《造命宗镜集》另说逢${z.lu}日、${shiSay(z.lu)}安灶好，挑日子时可以优先。`)}</p>
                  <p>{tidy(`两部书都说安灶不用${TAIWEI.join('、')}这五种日子（每 60 天各轮到一次）。`)}</p>
                </More>
              )}
              <More title="厕所、储物间、水井放哪（老说法）">
                <p>{tidy(`厕所宜在${words([...res.ce])}；储物间宜在${words([...res.cang[1]])}${res.cang[0] ? `，${dirOf(res.cang[0])}也行` : ''}。`)}</p>
                {/* D-0047：同书「宜开生旺方」和袁天罡断两条合看——两说都合的才推荐，被袁天罡断点到的单写一行（坐西的房子西边那两格也在这里，不另立说法） */}
                <p>{tidy(jing.ok.length
                  ? `水井：书上一条说宜开在房子的生旺方，一条逐个方向断吉凶（袁天罡断）。两条说法都合的是${words(jing.ok)}${jing.li.length ? `，其中${words(jing.li)}袁天罡断也说利` : ''}${shen.length ? `；${words(shen)}书上另说「透泉深」（泉水在深处）` : ''}。`
                  : `水井：按「宜开生旺方」和袁天罡断两条合看，没有两说都合的方位；袁天罡断自己说利的是${words(jing.yuan)}。`)}</p>
                {/* 第三轮 6：原话字面吓人（「子上出颠人」「乾宫应坏腿」），主行只说白话，原话收进下面「书里怎么说」 */}
                {jing.split.length > 0 && <p>{tidy(`${words(jing.split.map(([c]) => c))}：按生旺方可以，《剋择讲义》里的袁天罡断说这${jing.split.length > 1 ? '几' : '一'}方不利，不取。`)}</p>}
                <p>{tidy(`${jing.split.some(([, q]) => q.includes('兑方')) ? '' : '书上还说西边（兑方）宜静，不宜打井；'}井和灶不宜正对。`)}</p>
              </More>
              {jing.split.length > 0 && (
                <More title="水井不取的方位，古书怎么说">
                  <p>{tidy('《剋择讲义》里袁天罡断的原话，照录：')}</p>
                  {[...new Set(jing.split.map(([, q]) => q))].map((q) => <p key={q}>{tidy(`${words(jing.split.filter(([, x]) => x === q).map(([c]) => c))}：「${q}」`)}</p>)}
                </More>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
