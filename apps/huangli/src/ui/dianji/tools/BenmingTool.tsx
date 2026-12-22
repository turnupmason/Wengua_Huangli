/**
 * 推算「本命与流年」：一个人的生年，看某一年犯不犯太岁、值哪颗星、哪一方不宜动土（命杀）、哪几天要小心；
 * 真禄马贵人、各月两书的说法、全年忌日都收在「展开」里。
 * 全部在手机上算（domain/benming.ts），不上传。犯太岁用「我家」同一套（services/jia.ts fanTaisui、taisuiLight）。
 */
import { useRef, useState } from 'react';
import { Solar } from 'lunar-javascript';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { ZHI } from '../../../domain/ganzhi';
import { GONG_FANG, GONG_SHAN, benming, type Benming } from '../../../domain/benming';
import { elderName, fanTaisui, gzOfYear, jiaNames, taisuiLight, toBeijing, useJia, wifeLead, yearGz, type Jia } from '../../../services/jia';
import { Answer, Basis, More, Tag, Todo, type Tone } from '../answer';
import './Benming.css';
import { ANIMALS, Bad, Form, Hint, Live, ShareBar, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';
import { DateBox } from '../../DateBox';

type F = { who: string; birth: string; time: string; tz: string; byear: string; sex: '' | '男' | '女'; year: string };
type Person = { name: string; birth?: string; time?: string; tz?: string; year?: number; sex?: '男' | '女' };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const shu = (gz: string) => `属${ANIMALS[ZHI.indexOf(gz[1])]}`;
const fang = (g: string) => (g === '中' ? '房子正中（中宫）' : `${GONG_FANG[g]}（${g}宫，${[...GONG_SHAN[g]].join('、')}三山）`);
const fangShort = (g: string) => (g === '中' ? '正中' : GONG_FANG[g]);
const JIRI_SAY = (who: string): Record<Benming['jiri'][number]['kind'], string> => ({
  本命日: `本命日（日子的干支和${who}的生年干支一样）：《永宁通书》说也忌，入宅、动工、上任尽量避开。`,
  天比地冲: '天比地冲（天干相同、地支相冲）：《永宁通书》《协纪辨方书》说忌，《永吉通书》说不必忌，介意的可避开。',
  天克地冲: `天克地冲（日干克${who}的生年天干、地支相冲）：《永宁通书》列为本命忌日，大事都避开。`,
  '天克地冲（反）': `天克地冲（${who}的生年天干克日干、地支相冲）：也是相冲的日子，大事都避开。`,
});

/**
 * 家里八方（上北下南、左西右东）。本命这几样都按八方算（一方三山同一个说法），不用房子平面图的每方三行，
 * 一格一个标签，样式借 dj-plan9（同出行的八方图）。
 */
const GRID9 = ['乾', '坎', '艮', '兑', '中', '震', '坤', '离', '巽'];
function Plan8({ year, who, spot }: { year: number; who: string; spot: (g: string) => { tone: Tone; tag: string } | undefined }) {
  return (
    <figure className="dj-plan9 bm-plan">
      <div className="dj-plan9-grid" role="table" aria-label={`${year}年家里各方位`}>
        {GRID9.map((g) => {
          const v = spot(g);
          return (
            g === '中' ? (
              // 设计复审 g5：正中格和安灶、修房、门水同一写法（「房子正中」，下一行是标签），不用方位名的粗衬线
              <div key={g} role="row" className="dj-plan9-c"><span role="cell">房子正中{v && <><br /><Tag tone={v.tone}>{v.tag}</Tag></>}</span></div>
            ) : (
              <div key={g} role="row">
                <b role="rowheader">{tidy(GONG_FANG[g])}</b>
                <span role="cell">{v ? <Tag tone={v.tone}>{v.tag}</Tag> : '—'}</span>
              </div>
            )
          );
        })}
      </div>
      <figcaption>{tidy(`上北下南、左西右东，站在房子正中看。「别动土」：这一年这一边别大修、别动土。「吉星到」：老书说${who}的吉星这一年到这一边，修整这一边、房子朝着这一边都好。`)}</figcaption>
    </figure>
  );
}

function peopleOf(j: Jia, today: string): Person[] {
  const [a, b] = jiaNames(j);
  const all: Person[] = [
    { name: a, birth: j.birth, time: j.time, tz: j.tz, sex: j.single ? j.sex : '男' },
    ...(j.single ? [] : [{ name: b, birth: j.nvBirth, time: j.nvTime, tz: j.nvTz, sex: '女' as const }]),
    ...(j.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today).map((k) => ({ name: k.name || '孩子', birth: k.birth, time: k.time, sex: k.sex })),
    ...(j.elders ?? []).filter((e) => e.year >= 1901).map((e) => ({ name: elderName(e, j.elders!), year: e.year })),
  ];
  return all.filter((p) => p.birth || p.year);
}
const formOf = (p: Person | undefined, year: string): F => ({ who: p?.name ?? '', birth: p?.birth ?? '', time: p?.time ?? '', tz: p?.tz ?? '', byear: p?.year ? String(p.year) : '', sex: p?.sex ?? '', year });

export default function BenmingTool() {
  const [now] = useState(nowParts);
  const [jia, saveJia] = useJia();
  const people = peopleOf(jia, now.date);
  // 第八轮 P10（k21-B4）：「我家」以妻子为主的，先填妻子
  const lead = (!jia.single && wifeLead(jia) && people.find((p) => p.name === jiaNames(jia)[1] && p.birth === jia.nvBirth)) || people[0];
  // 第十轮 p09-9 p12-10 p36-8 p30-6：12 月起这一年只剩几天，默认看明年
  const blank = formOf(lead, String(Number(now.date.slice(0, 4)) + (now.date.slice(5, 7) === '12' ? 1 : 0)));
  const saved = useSaved<F>();
  const asked = useRef(!!saved); // 回看试用那次不再问性别
  const [form, setForm] = useDraft<F>('benming', saved ?? blank, JSON.stringify([jia.name, lead]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<{ r: Benming; gz: string; one: Jia } | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const gzNow = form.birth ? yearGz(...toBeijing(form.birth, form.time, form.tz)) : /^\d{4}$/.test(form.byear) ? gzOfYear(Number(form.byear)) : undefined;
  const run = () => {
    const y = Number(form.year);
    const by = Number(form.byear);
    const why: [string, string] | null = !form.birth && !form.byear ? ['birth', '请填生日，或者只填出生年，再点「看本命」。']
      : form.birth && (form.birth < '1901-01-01' || form.birth > now.date || !gzNow) ? ['birth', '生日请填 1901 年到今天之间的日子。']
      : !form.birth && (!Number.isInteger(by) || by < 1901 || by > Number(now.date.slice(0, 4))) ? ['byear', '出生年请填 1901 年到今年之间的年份。']
      : !Number.isInteger(y) || y < 1902 || y > 2098 ? ['year', '看哪一年：请填 1902 到 2098 之间的年份。']
      : y < Number((form.birth || form.byear).slice(0, 4)) ? ['year', '看的年份不能早于出生那一年。']
      : null;
    if (why) {
      setRes(null);
      return fail(...why);
    }
    // 第十轮 p30-1 p03-11：没选性别先提醒一次，不算、不扣免费那一次；再点一次就按不选算
    if (!form.sex && !asked.current) {
      asked.current = true;
      setRes(null);
      return fail('sex', '还没选性别：选了才能看这一年轮到哪颗值年星。不想选，再点一次「看本命」。');
    }
    ok();
    setRan(form);
    const gz = gzNow!;
    const lunarYear = form.birth ? Solar.fromYmd(...(form.birth.split('-').map(Number) as [number, number, number])).getLunar().getYear() : by;
    const one: Jia = form.birth ? { single: true, birth: form.birth, time: form.time || undefined, tz: form.tz || undefined, nanName: '你' } : { single: true, elders: [{ name: '你', year: by }] };
    setRes({ r: benming(gz, y, lunarYear, form.sex || undefined), gz, one });
  };
  useReplay(run);
  const r = res?.r;
  const who = ran?.who || '你';
  const zhi = r?.yearGz[1] ?? '';
  const heavy = res && r ? fanTaisui(res.one, zhi, now.date) : [];
  const light = res && r ? taisuiLight(res.one, zhi, now.date) : [];
  return (
    <div className="dj-tool">
      <Form
        title="生日和要看的年份" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="看本命"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选家里的人（「我家」填过的会列出来），或直接填生日；不知道生日的只填出生年。选性别、看哪一年，点「看本命」。"
        /* 设计复审 g5-20：隐私一句挪到生日框下，和别的推算同一说法 */
      >
        {people.length > 0 && (
          // 设计复审 g5-6：「看谁：」原是行内带冒号的细字，改成和别的字段一样标签在上、粗体（写法同神诞的「查什么」）
          <div className="alm-place-pick sd-pick pro-wide bm-who" role="group" aria-labelledby="bm-who">
            <span id="bm-who">看谁</span>
            {people.map((p) => <button key={p.name} type="button" aria-pressed={form.who === p.name} onClick={() => setForm(formOf(p, form.year))}>{p.name}</button>)}
          </div>
        )}
        <Bad at={at('birth')}><label>生日（公历，选填）<Hint>生日只存在这台设备上，全部在本机算。</Hint><DateBox type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value, time: '', tz: '', who: '' })} /><ZhDate value={form.birth} extra={form.birth && gzNow ? `，${shu(gzNow)}` : undefined} /></label></Bad>
        {/* 设计复审 g5：填了生日就不再摆「只知道出生年」 */}
        {!form.birth && <Bad at={at('byear')}><label>只知道出生年（公历）<Hint>按这一年立春后出生算；一月、二月初出生的，属相可能要往前算一年，能填生日最好。</Hint>
          <input type="number" inputMode="numeric" min={1901} max={Number(now.date.slice(0, 4))} placeholder="如 1985" value={form.byear} onChange={(e) => set({ byear: e.target.value, who: '' })} />
          {gzNow && <small className="alm-jia-small alm-zhdate">{tidy(`即 ${gzNow}年，${shu(gzNow)}`)}</small> /* 第九轮 iOS 终版：没填不留空行 */}
        </label></Bad>}
        <Bad at={at('sex')}><label>性别（排值年星用）
          <select value={form.sex} onChange={(e) => set({ sex: e.target.value as F['sex'] })}>
            <option value="">不选</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </label></Bad>
        <Bad at={at('year')}><label>看哪一年<input type="number" inputMode="numeric" min={1902} max={2098} value={form.year} onChange={(e) => set({ year: e.target.value })} /></label></Bad>
      </Form>
      <Live say={r ? '本命与流年已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result bm-result">
        {r && res && ran && (() => {
          const ts = heavy[0]?.kind;
          const tsWord = ts === '值' ? '值太岁（本命年）' : ts === '冲' ? '冲太岁' : '不犯太岁';
          const careful = r.jiri.filter((j) => j.kind.startsWith('天克')).flatMap((j) => j.dates).sort();
          const soon = (careful.some((d) => d >= now.date) ? careful.filter((d) => d >= now.date) : careful).slice(0, 3);
          const zhenGong = new Set(r.zhen.map((z) => z.gong));
          const noDig = fangShort(r.nianDe);
          // 立春前的几天已在下一个公历年，带上年份
          const ymd = (d: string) => (d.slice(0, 4) === String(r.year) ? md(d) : `${Number(d.slice(0, 4))}年${md(d)}`);
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={ts || light.length /* 第十轮 p32-8：较轻的也不用绿边 */ ? 'ping' : 'ji'}
                head={`${r.year}年：${who}${ts === '值' ? '是本命年' : ts === '冲' ? '冲太岁' : light.length ? `${light[0].kind}太岁（较轻，不用怕）` : '不犯太岁'}`} /* 第十轮 p13-10：「值计都」没人看得懂，星名放到下面那一行 */
                say={tidy(ts ? '老说法里这一年做事宜稳当些，动土和大事照下面避开就好。' : light.length ? '整年多留意就好；动土和大事照下面避开就好。' : '太岁这一年不用担心；动土和大事照下面避开就好。')}
                rows={[
                  ['太岁', ts ? <>{tsWord}<small>{tidy(ts === '值' ? `${shu(res.gz)}的人逢${shu(r.yearGz)}年` : `${shu(res.gz)}和${shu(r.yearGz)}年正好相冲`)}</small></> : light.length ? <>{`${light[0].kind}太岁`}<small>{tidy(`${shu(res.gz)}和${shu(r.yearGz)}年民间算「相${light[0].kind}」，比值太岁、冲太岁轻`) /* 第八轮 P10（k22 x6）：和今日页同一说法 */}</small></> : <>不犯<small>{tidy('不值、不冲，也不刑、害、破')}</small></>],
                  ['值年星', r.star ? <>{r.star.name}<small>{tidy(/^(吉利|见官有理，)/.test(r.star.say) ? '九颗星轮着值年，老书说这年顺当' : '九颗星轮着值年，老书说这年做事稳当些就好') /* 第十轮 p28-8：不对一整年下判语；原话在「书上怎么说」 */}</small></> : <>未计算<small>{tidy(!ran.sex ? '选了性别才排（男女排法不同）' : r.age !== null && r.age < 11 ? '值年星从 11 岁起排' : '值年星排到 99 岁')}</small></>],
                  ['别动土的方位', <>{r.nianDe === '中' ? '房子正中' : `家里${noDig}这一边`}<small>{tidy(r.nianDe === '中' ? '这一年这一处别大修、别动土' : '这一年这一边别大修、别动土；房子朝着这一边无妨')}</small></>],
                  // 第八轮 P10（z1-B5）：天克地冲正、反两种各 60 天轮一次，合在一起不是每 60 天一次
                  ['小心的日子', <>{soon.map(ymd).join('、')}<small>{tidy(`${soon.length > 1 ? '这些日子' : '这天'}冲${who}（和${who}的出生年相冲），${who === '你' ? '' : `${who}要办的`}搬家、动工、结婚这类大事避开；冲属相的日子每 12 天就有一天，这几天是其中最重的，${r.jiri.filter((j) => j.kind.startsWith('天克') && j.dates.some((d) => soon.includes(d))).length > 1 ? '这两种相冲的日子各 60 天轮一次' : '每 60 天轮一次'}`)}</small></>],
                ]}
              />
              <Todo
                items={[
                  tidy(`家里要装修、动土的，${r.nianDe === '中' ? '房子正中' : `${noDig}这一边`}这一年先别动；别的方位动工前，先到「修房动土」看今年能不能动（这一页只看${who}的出生年，没算太岁在哪一方）。`),
                  tidy('搬家、开工、结婚这类大事，避开上面列的日子；哪天好，去「选日子」挑。'),
                  // 第十轮 p10-6：手填的生日，选日子那边不知道，会把小心的日子列成「可考虑」
                  ...(ran.birth && !people.length ? [tidy([<button key="b" type="button" className="dj-inline" onClick={() => saveJia({ ...jia, single: true, birth: ran.birth, ...(ran.time ? { time: ran.time } : {}), ...(ran.sex ? { sex: ran.sex } : {}) })}>把这个生日记到「我家」</button>, '，「今日」和「选日子」也会替你避开这些日子。'])] : ran.birth && jia.birth === ran.birth ? ['这个生日已在「我家」，「选日子」也会替你避开这些日子。'] : []),
                  ...(ts ? [tidy('犯太岁的，老习俗是年初去拜一拜太岁，求个心安。')] : r.star ? [tidy(`值年星照老规矩可以点灯祈福，图个心安（做法放在结果下方）。`)] : []), // 设计复审 g5-21：不引用控件名「展开」
                ]}
              />
              <ShareBar tool="本命与流年" path="benming" big={`${r.year}年：${who === '你' ? '我' : who}${ts === '值' ? '是本命年' : ts === '冲' ? '冲太岁' : light.length ? `${light[0].kind}太岁（较轻）` : '不犯太岁'}`} lines={[...(r.star ? [`值年星：${r.star.name}`] : []), `${noDig}这一边别动土`, `小心的日子：${soon.map(ymd).join('、')}`]} />
              <section>
                <h3 className="dj-h">家里各方位（{r.year}年）</h3>
                <Plan8 year={r.year} who={who} spot={(g) => (g === r.nianDe ? { tone: 'xiong', tag: '别动土' } : zhenGong.has(g) ? { tone: 'ji', tag: '吉星到' } : undefined)} />
              </section>
              <More title="太岁、值年星：书上怎么说">
                <p>{tidy(`${who}：${res.gz}年生，${shu(res.gz)}。${r.year}年（${r.yearGz}年）从${r.year}年${md(r.from)}立春起，到${Number(r.to.slice(0, 4))}年${md(r.to)}。`)}</p>
                <h4>太岁</h4>
                <p>{tidy(`太岁就是这一年的年支，${r.yearGz}年太岁在${zhi}（${shu(r.yearGz)}）。属相和太岁相同叫值太岁（本命年），正相对叫冲太岁，是犯太岁里较重的；民间另说相刑、相害、相破，比这两种轻。`)}</p>
                {(heavy.length > 0 || light.length > 0) && <p>{tidy('《永吉通书》讲动土起房、下葬的选年：太岁和当家人生年相刑、相冲、相破、相害，叫「战斗太岁」，书说不宜用。平常过日子，民间多是这一年做事稳当些、去拜一拜太岁求个心安。')}</p>}
                <h4>值年星</h4>
                {r.star ? (
                  <>
                    <p>{tidy(`《玉匣记》说人从 11 岁起每年由九颗星之一「值年」，男女排法不同，九年一轮。${r.year}年${who}虚岁 ${r.age}，${ran.sex}命值「${r.star.name}」。书上说：${r.star.say}`)}</p>
                    <p>{tidy(`燃灯祈福的老规矩：每月农历${r.star.day}这颗星下界，用${r.star.paper}纸写牌位，点灯 ${r.star.lamps} 盏，朝${r.star.face}拜。是旧时民俗，图个心安就好。`)}</p>
                  </>
                ) : (
                  <p>{tidy(!ran.sex ? '选了性别才能排值年星（男女排法不同）。' : `${r.year}年${who}虚岁 ${r.age}；《玉匣记》的值年星从 11 岁排到 99 岁。`)}</p>
                )}
              </More>
              <More title="每个月别动土的方位">
                <p>{tidy(`把这一年的干支${r.yearGz}放在房子正中，按九宫的次序一格一格往八方数（叫「飞宫」），数到${who}的生年${res.gz}落在${fang(r.nianDe)}。书上说这一年这一处不宜动土修造，叫「年的」（本命的煞）。《造命宗镜集》说这一方「可向不可坐」：房子朝着它还可以，背靠它不宜；《永吉通书》说法相同。`)}</p>
                <p>{tidy(`各月：《造命宗镜集》用这个月的干支同样数一遍，本命落的那一方这个月不宜修（比年的轻）；《永吉通书》看这个月飞到年的那一方的干支，它的五行（纳音）克${who}的生年，这个月修那一方更要避开。下表第二列按《造命宗镜集》，第三列按《永吉通书》：`)}</p>
                <div className="dj-table is-short1">
                  <table>
                    <thead><tr><th>月份</th><th>这个月别修</th><th>{tidy([fangShort(r.nianDe), "这一边"])}</th></tr></thead>
                    <tbody>
                      {r.months.map((m) => <tr key={m.gz}><td>{m.name}<br /><small>{tidy([m.jie, "起"])}</small></td><td>{tidy(fangShort(m.zongjing))}</td><td>{tidy(m.yongji.ke ? '更要避开' : '—')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="吉星这一年、每月到哪">
                <p>{tidy(`按${who}的生年天干推出带干支的禄（福禄）、马（奔走）、贵人（贵人相助），再用这一年、各月的干支放在正中飞，看落到哪一方。《协纪辨方书》说这几颗星飞到房子坐向的那一方，动土起房、下葬、安床、入宅都大吉。`)}</p>
                <ul className="dj-list">
                  {r.zhen.map((z, i) => <li key={i}>{tidy(`${z.name}（${z.gz}）：这一年到${fang(z.gong)}。`)}</li>)}
                </ul>
                <div className="dj-table">
                  <table>
                    <thead><tr><th>月份</th>{r.zhen.map((z, i) => <th key={i}>{tidy(z.name)}<br /><small>{tidy(z.gz)}</small></th>)}</tr></thead>
                    <tbody>
                      {r.months.map((m) => <tr key={m.gz}><td>{m.name}<br /><small>{tidy([m.jie, "起"])}</small></td>{m.zhen.map((g, i) => <td key={i}>{tidy(fangShort(g))}</td>)}</tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
              <More title="这一年全部要小心的日子">
                <p>{tidy(`这一年里（立春到下一年立春前），干支和${who}的生年相同或相冲的几种日子，每 60 天轮一次：`)}</p>
                <ul className="dj-list">
                  {r.jiri.map((j) => <li key={j.kind}>{tidy(`${j.gz}日：${j.dates.map((d) => `${d.slice(0, 4) === String(r.year) ? '' : `${d.slice(0, 4)}年`}${md(d)}`).join('、')}。${JIRI_SAY(who)[j.kind]}`)}</li>)}
                </ul>
              </More>
              <Basis>{tidy('出处：《玉匣记》《造命宗镜集》《永吉通书》《协纪辨方书》《永宁通书》。都是旧时的讲究。')}</Basis>
            </>
          );
        })()}
      </div>
    </div>
  );
}
