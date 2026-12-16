/**
 * 推算「本命与流年」：一个人的生年，看某一年犯不犯太岁、值哪颗星、本命落哪一方（命杀）、真禄马贵人到哪一方、哪几天是本命忌日。
 * 全部在手机上算（domain/benming.ts），不上传。犯太岁用「我家」同一套（services/jia.ts fanTaisui、taisuiLight）。
 */
import { useState } from 'react';
import { Solar } from 'lunar-javascript';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { ZHI } from '../../../domain/ganzhi';
import { GONG_FANG, GONG_SHAN, benming, type Benming } from '../../../domain/benming';
import { elderName, fanTaisui, gzOfYear, jiaNames, taisuiLight, toBeijing, useJia, yearGz, type Jia } from '../../../services/jia';
import { ANIMALS, Bad, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';

type F = { who: string; birth: string; time: string; tz: string; byear: string; sex: '' | '男' | '女'; year: string };
type Person = { name: string; birth?: string; time?: string; tz?: string; year?: number; sex?: '男' | '女' };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const shu = (gz: string) => `属${ANIMALS[ZHI.indexOf(gz[1])]}`;
const fang = (g: string) => (g === '中' ? '房子正中（中宫）' : `${GONG_FANG[g]}（${g}宫，${[...GONG_SHAN[g]].join('、')}三山）`);
const fangShort = (g: string) => (g === '中' ? '正中' : GONG_FANG[g]);
const JIRI_SAY: Record<Benming['jiri'][number]['kind'], string> = {
  本命日: '本命日（日子的干支和你的生年干支一样）：《永宁通书》说也忌；选日子里入宅、动工、上任逢本命日只提醒。',
  天比地冲: '天比地冲（天干相同、地支相冲）：《永宁通书》列为本命忌日；《协纪辨方书》也忌，《永吉通书》认为不必忌，选日子里只提醒。',
  天克地冲: '天克地冲（日干克你的生年天干、地支相冲）：《永宁通书》列为本命忌日；选日子里填了生日的，大多数事逢这天不选。',
  '天克地冲（反）': '你的生年天干克日干、地支相冲：《永宁通书》表里没有这一种，选日子也算作天克地冲，大多数事逢这天不选。',
};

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
  const [jia] = useJia();
  const people = peopleOf(jia, now.date);
  const blank = formOf(people[0], now.date.slice(0, 4));
  const [form, setForm] = useDraft<F>('benming', useSaved<F>() ?? blank, JSON.stringify([jia.name, people[0]]));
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
        title="本命与流年"
        runLabel="看本命"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选家里的人（「我家」填过的会列出来），或直接填生日；不知道生日的只填出生年。选性别、看哪一年，点「看本命」。"
        note="全部在手机上算，生日不上传。"
      >
        {people.length > 0 && (
          <p className="alm-place-pick pro-wide">
            看谁：
            {people.map((p) => <button key={p.name} type="button" aria-pressed={form.who === p.name} onClick={() => setForm(formOf(p, form.year))}>{p.name}</button>)}
          </p>
        )}
        <Bad at={at('birth')}><label>生日（公历，可空）{form.birth && gzNow ? `：${shu(gzNow)}` : ''}<input type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value, time: '', tz: '', who: '' })} /><ZhDate value={form.birth} /></label></Bad>
        {!form.birth && <Bad at={at('byear')}><label>只知道出生年（公历）{gzNow ? `：${gzNow}年，${shu(gzNow)}` : ''}<input type="number" inputMode="numeric" min={1901} max={Number(now.date.slice(0, 4))} value={form.byear} onChange={(e) => set({ byear: e.target.value, who: '' })} /></label></Bad>}
        {!form.birth && <p className="dj-lead pro-wide">只填年的，按这一年立春后出生算；一月、二月初出生的，属相可能要往前算一年，能填生日最好。</p>}
        <label>性别（排值年星用）
          <select value={form.sex} onChange={(e) => set({ sex: e.target.value as F['sex'] })}>
            <option value="">不选</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </label>
        <Bad at={at('year')}><label>看哪一年<input type="number" inputMode="numeric" min={1902} max={2098} value={form.year} onChange={(e) => set({ year: e.target.value })} /></label></Bad>
      </Form>
      <Live say={r ? '本命与流年已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {r && res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${who}：${res.gz}年生，${shu(res.gz)}。看 ${r.year} 年（${r.yearGz}年）：从 ${r.year} 年${md(r.from)}立春，到 ${Number(r.to.slice(0, 4))} 年${md(r.to)}。`)}</p>

            <h3 className="dj-h">犯不犯太岁</h3>
            <p className="dj-lead">{tidy(`太岁就是这一年的年支，${r.yearGz}年太岁在${zhi}（${shu(r.yearGz)}）。`)}</p>
            <ul className="dj-list">
              {heavy.map((x) => <li key={x.kind}>{tidy(x.kind === '值' ? `值太岁：${shu(res.gz)}的人今年是本命年。` : `冲太岁：${shu(res.gz)}和今年${shu(r.yearGz)}相冲，是犯太岁里较重的一种。`)}</li>)}
              {light.map((x) => <li key={x.kind}>{tidy(`${x.kind}太岁：民间另一说，比值、冲轻，知道就好。`)}</li>)}
              {!heavy.length && !light.length && <li>{tidy('今年不犯太岁（不值、不冲，也不刑、害、破）。')}</li>}
            </ul>
            {(heavy.length > 0 || light.length > 0) && <p className="pro-why">{tidy('《永吉通书》讲动土起房、下葬的选年：太岁和当家人生年相刑、相冲、相破、相害，叫「战斗太岁」，书说不宜用。平常过日子，民间多是这一年做事稳当些、去拜一拜太岁求个心安。')}</p>}

            <h3 className="dj-h">值年星（九曜）</h3>
            {r.star ? (
              <>
                <p className="dj-lead">{tidy(`${r.year} 年${who}虚岁 ${r.age}，${ran.sex}命值「${r.star.name}」（《玉匣记》值年星辰，男女排法不同，九年一轮）。`)}</p>
                <ul className="dj-list">
                  <li>{tidy(`书上说：${r.star.say}`)}</li>
                  <li>{tidy(`燃灯祈福的老规矩：每月农历${r.star.day}这颗星下界，用${r.star.paper}纸写牌位，点灯 ${r.star.lamps} 盏，朝${r.star.face}拜。`)}</li>
                </ul>
                <p className="pro-why">{tidy('值年星是旧时的民俗说法，碰上书上说不太好的星，照老规矩点灯祈福，图个心安就好。')}</p>
              </>
            ) : (
              <p className="dj-lead">{tidy(!ran.sex ? '选了性别才能排值年星（男女排法不同）。' : r.age !== null && r.age < 11 ? `${r.year} 年${who}虚岁 ${r.age}：《玉匣记》的值年星从 11 岁排起，10 岁以下书上没有。` : `${r.year} 年${who}虚岁 ${r.age}：《玉匣记》的值年星只排到 99 岁。`)}</p>
            )}

            <h3 className="dj-h">本命落在哪一方（命杀）</h3>
            <p className="dj-lead">{tidy(`把今年的干支${r.yearGz}放在房子正中，按九宫的次序一格一格往下数，数到${who}的生年${res.gz}落在${fang(r.nianDe)}。书上说今年${r.nianDe === '中' ? '房子正中这一处' : '这一方'}不宜动土修造，叫「年的」（本命的煞）。`)}</p>
            <p className="pro-why">{tidy('两部书都这样说：《造命宗镜集》说这一方「可向不可坐」，房子朝着这一方还可以，坐在这一方（背靠这一方）不宜；《永吉通书》说「占向犹可，占山大不宜」。房子正中、一方指的是以房子中心看出去的方向。')}</p>
            <p className="dj-lead">{tidy('各月：《造命宗镜集》用这个月的干支同样数一遍，本命落的那一方这个月不宜修（比年的轻）；《永吉通书》看这个月飞到年的那一方的干支，纳音五行克你的生年纳音，这个月修那一方更要避开。两说并列：')}</p>
            <div className="dj-table">
              <table>
                <thead><tr><th>月份</th><th>《造命宗镜集》这个月别修</th><th>《永吉通书》{fangShort(r.nianDe)}这个月</th></tr></thead>
                <tbody>
                  {r.months.map((m) => <tr key={m.gz}><td>{m.name}（{m.jie}起）</td><td>{fangShort(m.zongjing)}</td><td>{m.yongji.ke ? '更要避开' : '—'}</td></tr>)}
                </tbody>
              </table>
            </div>

            <h3 className="dj-h">真禄、真马、真贵人到哪一方</h3>
            <p className="dj-lead">{tidy(`这几颗是${who}的吉星，按生年天干推出带干支的禄、马、贵人，再用今年、各月的干支放在正中飞，看落到哪一方。《协纪辨方书》说本命真禄马贵人飞到房子坐向的那一方，动土起房、下葬、安床、入宅都大吉。`)}</p>
            <ul className="dj-list">
              {r.zhen.map((z, i) => <li key={i}>{tidy(`${z.name}（${z.gz}）：今年到${fang(z.gong)}。`)}</li>)}
            </ul>
            <div className="dj-table">
              <table>
                <thead><tr><th>月份</th>{r.zhen.map((z, i) => <th key={i}>{z.name}</th>)}</tr></thead>
                <tbody>
                  {r.months.map((m) => <tr key={m.gz}><td>{m.name}</td>{m.zhen.map((g, i) => <td key={i}>{fangShort(g)}</td>)}</tr>)}
                </tbody>
              </table>
            </div>

            <h3 className="dj-h">本命忌日</h3>
            <p className="dj-lead">{tidy(`这一年里（立春到下一年立春前），干支和${who}的生年相冲的几种日子，每 60 天轮一次：`)}</p>
            <ul className="dj-list">
              {r.jiri.map((j) => <li key={j.kind}>{tidy(`${j.gz}日：${j.dates.map((d) => `${d.slice(0, 4) === String(r.year) ? '' : `${d.slice(0, 4)} 年`}${md(d)}`).join('、')}。${JIRI_SAY[j.kind]}`)}</li>)}
            </ul>
            <p className="pro-why">{tidy('具体办哪件事、哪天好，以「选日子」里那件事的结论为准。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
