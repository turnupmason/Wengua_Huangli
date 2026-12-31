/**
 * 推算「迎亲方位」：新娘属相（「我家」填了两人时带入妻子／新娘的生年）、婚期。结果先说新娘上下车面朝哪边、婚床怎么放、拜堂避开哪两处、
 * 迎亲路上别迎着哪边走；天狗各部位、书上的推法收在「展开」里。逻辑在 domain/yingqin.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { CompassGo } from '../../CompassGo';
import { ZhDate } from '../../JiaParts';
import type { Yingqin } from '../../../domain/yingqin';
import { CHONG, ZHI } from '../../../domain/ganzhi';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { bjOf, useJia, yearGz } from '../../../services/jia';
import { comingDates } from '../../../services/picked';
import { HUN_GZ_KEY, readLocal } from '../../../services/pickArgs';
import { Answer, More, Todo } from '../answer';
import { cnDate, late } from '../toolBase';
import { ANIMALS, Bad, Form, Hint, Live, ShareBar, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, useRun } from '../toolKit';
import { DateBox } from '../../DateBox';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/yingqin'));

type F = { zhi: string; date: string };
const inPlace = (x: string) => (x.startsWith('在') ? x : `在${x}`);
/** 二十四山之一（含地支）→ 白话方向，如 丙 → 南偏东。 */
const dirOf = (s: string) => ((d) => (d.length === 1 ? `正${d}` : d))(menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir); // 单字方向写「正东」，和太白、上下车的写法一致
/** 书上的房间（旧式院落）→ 白话。 */
const ROOMS: Record<string, string> = {
  '堂房西间、南房东间': '住楼房照这个朝向摆就行；旧式院子放在正房靠西那间，或南屋靠东那间',
  '东房北间、西房南间': '住楼房照这个朝向摆就行；旧式院子放在东屋靠北那间，或西屋靠南那间',
};

/** 第十一轮 r11-14：别处已经填过、定过的新娘属相和婚期（标过「就定这天」的、婚嫁日课单、合婚），直接带入；过去的婚期不带。 */
export function weddingKnown(today: string): F & { from: string } {
  const l = readLocal<{ type?: string; couple?: { bride?: string } | null; choices?: Record<string, { date?: string }> }[]>('huangli.pro.v1');
  const ke = (Array.isArray(l) ? l : []).filter((c) => c?.type === 'marriage');
  const day = (c: (typeof ke)[number]) => (c.choices?.jiaqu?.date ?? '') >= today ? c.choices!.jiaqu!.date! : '';
  const one = ke.find(day) ?? ke[0];
  const mine = comingDates(today).find((c) => c.event === 'jiaqu' && c.name !== '领证')?.date ?? '';
  return { zhi: one?.couple?.bride ?? readLocal<{ bride?: string }>(HUN_GZ_KEY)?.bride?.[1] ?? '', date: mine >= today ? mine : one ? day(one) : '', from: one?.couple?.bride ? '日课单' : '合婚' };
}

export default function YingqinTool() {
  const [jia] = useJia();
  const known = weddingKnown(nowParts().date);
  const mine = !jia.single && jia.nvBirth ? yearGz(...bjOf(jia, true))?.[1] ?? '' : '';
  const nv = mine || known.zhi;
  const [form, setForm] = useDraft<F>('yingqin', useSaved<F>() ?? { zhi: nv, date: known.date }, `${nv}${known.date}`);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Yingqin | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = useRun([calc], () => {
    if (!form.zhi) {
      setRes(null);
      return fail('zhi', '先选新娘的属相。', !form.date && ['date', '先选婚期。']);
    }
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `婚期请选 ${RANGE_SAY}。` : '先选婚期。');
    }
    ok();
    setRan(form);
    setRes(calc.now!.yingqin(form.zhi, form.date));
  });
  useReplay(run);
  return (
    <div className="dj-tool">
      <Form
        title="新娘与婚期"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && `新娘属${ANIMALS[ZHI.indexOf(ran.zhi)]}，${cnDate(ran.date)}结婚`}
      >
        <Bad at={at('zhi')}><label>新娘属相{nv && form.zhi === nv && <Hint>{`已按${mine ? '「我家」' : known.from}带入。`}</Hint> /* 设计复审 g5-33：真的带入了才说 */}
          <select value={form.zhi} onChange={(e) => set({ zhi: e.target.value })}>
            {!form.zhi && <option value="" data-ask>请选择</option>}
            {[...ZHI].map((z, i) => <option key={z} value={z}>属{ANIMALS[i]}</option>)}
          </select>
        </label></Bad>
        <Bad at={at('date')}><label>婚期（公历）{!!known.date && form.date === known.date && <Hint>已按你定的婚期带入，可以改。</Hint>}<DateBox type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
      </Form>
      <Live say={res ? '迎亲方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const tb = res.taibai;
          const tbFang = tb.a !== '中央' && tb.a !== '在天' ? tb.a : null;
          const [head, tail] = res.tiangou;
          // 第十轮 p11-6：备选方向正好是太白那边时说清——站着朝一下可以，车别往那边开
          const both = (f: string) => (f === tbFang ? `；这天太白也在${f}，站着朝一下可以，车别迎着那边开` : '');
          const shu = ANIMALS[ZHI.indexOf(res.zhi)];
          const hit = CHONG(res.dayGz[1]) === res.zhi; // 这天冲新娘：选日子里婚嫁最多算凶，这一页也要说（盲审六 x29m-2）
          // 页面上那几行，发出去的也从这里取：[哪一样, 结论, 小字说明]
          const head1 = `新娘上下车面朝${res.jiao}`;
          const rows: [string, string, string][] = [
            res.xishen === res.jiao ? ['喜神方', `也在${res.xishen}`, '喜神方是婚期这天的吉方，正好同一边'] : ['不方便时', `改朝${res.xishen}也行`, `婚期这天的喜神方，也吉利${both(res.xishen)}` /* 设计复审 g5-32：「不是一回事」只在「拜堂避开」那一行说一次 */],
            ['婚床', `床头靠${dirOf(res.chuang.zuo)}`, `床尾朝${dirOf(res.chuang.xiang)}。${ROOMS[res.chuang.rooms]}`],
            ['拜堂避开', `屋里${dirOf(head.zhi)}、${dirOf(tail.zhi)}两处`, `老说法叫「天狗头、尾」，新人进门、拜堂别踩这两处（从屋子正中看）${[dirOf(head.zhi), dirOf(tail.zhi)].includes(res.jiao) ? `；这是屋里的位置，和上面上下车面朝${res.jiao}不是一回事` : ''}` /* 推算 A5 */],
            ['迎亲路上', tbFang ? `别迎着${tbFang}走` : '这天哪边都可以', tbFang ? '这天「太白」在这边，老书说迎亲不宜迎着它' : '「太白」这天不在路上，不忌'],
          ];
          // 发出去的只带哪天、方位、要留心的：婚期、婚床、拜堂避开、迎亲路上（备选的喜神方不带；D-0047 第 45 条）
          const shareLines = rows.slice(1).map(([k, v]) => `${k}：${v}`);
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={hit ? 'ping' : 'ji'}
                head={head1}
                say={`${hit ? `这天冲新娘（属${shu}），老黄历说不宜结婚${ran.date >= nowParts().date ? '；日子还能改的，先看下面「可以这样用」' : ''}。` : ''}接亲那天，婚车停好后，新娘面朝${res.jiao}上车、下车，老讲究图个吉利${both(res.jiao)}。这里说的是人上下车面朝哪边；${tbFang ? '婚车路上避开哪边，看下面「迎亲路上」' : '婚车往哪边开都行'}。`}
                rows={rows.map(([k, v, sub]) => [k, <>{v}<small>{tidy(sub)}</small></>])}
              />
              <Todo
                items={[
                  ...(hit && ran.date >= nowParts().date ? [tidy(['日子还没定死的，', <a key="p" className="dj-inline" href={`#/pick?e=jiaqu&m=${ran.date.slice(0, 7)}&d=${ran.date}`}>去选日子换一天</a>, '；定了的照常办。'])] : []),
                  tidy(['接亲前跟司机、伴娘说一声方向，到时', <CompassGo key="c" or="用手机指南针" title="罗盘" aims={[{ mark: '喜', name: '上下车面朝的一边', at: res.jiao, done: '新娘面朝这边' }]}>打开罗盘</CompassGo>, '对一下。']),
                  tidy(['布置婚房、摆拜堂的位置时，站在屋子正中，', <CompassGo key="c" or="用手机指南针" title="罗盘" aims={[{ mark: '床', name: '床头', at: res.chuang.zuo, where: dirOf(res.chuang.zuo), done: '床头靠这边' }, { mark: '头', name: '天狗头', at: head.zhi, where: dirOf(head.zhi), done: '进门、拜堂别踩这一处' }, { mark: '尾', name: '天狗尾', at: tail.zhi, where: dirOf(tail.zhi), done: '进门、拜堂别踩这一处' }]}>量床头和要避开的两处</CompassGo>, '。']),
                  '拜堂的垫子、敬茶的位置，别放在要避开的那两处。',
                  ...(tbFang ? [`路只能往${tbFang}走的，照常走，稳稳当当接到人就好。`] : []), // 余项 9
                  tidy(['新房里书桌放哪边、哪边别动工，', <a key="j" className="dj-inline" href="#/tuisuan/wojia">看我家九宫格</a>, '。']),
                ]}
              />
              <ShareBar key={`s${JSON.stringify(ran)}`} tool="迎亲方位" path="yingqin" big={head1} sub={`婚期 ${cnDate(ran.date)}，新娘属${shu}`} /* 图上最多三条，哪天、属什么放大字下面，不被挤掉（盲审五 w48m-7） */ lines={shareLines} />
              <More title="这些方向怎么定出来的">
                <p>{tidy(`婚期是农历${res.lunarText}，${res.dayGz}日，按节气是${res.season}季。`)}</p>
                <h4>上车、下车</h4>
                <p>{tidy(`《诹吉便览》把属相分四组，属${shu}在「${res.group}」这一组，上轿、下轿都面向${res.jiao}，意思是背着本命的方向。现在坐车接亲，照同一个方向就是。书上又说：这一方若正碰上五鬼、死门这类不好的方位，改为面向喜神方也可以；婚期这天喜神在${res.xishen}。`)}</p>
                <h4>婚床</h4>
                <p>{tidy(`书上写「床坐${res.chuang.zuo}向${res.chuang.xiang}」，放在${res.chuang.rooms}。「坐」是床头靠的一边，「向」是床尾朝的一边；${/堂房/.test(res.chuang.rooms) ? '「堂房」是旧式院落的正房' : ''}${/堂房/.test(res.chuang.rooms) && /[南东西]房/.test(res.chuang.rooms) ? '，' : ''}${(res.chuang.rooms.match(/[南东西]房/g) ?? []).map((r: string) => `「${r}」是院子${r[0]}面的屋子`).join('，')}。`)}</p>
                <h4>迎亲路上（太白）</h4>
                <p>{tidy(tb.a === tb.b
                  ? `太白是按农历日子轮方位的神煞（不是金星），婚期这天在${tb.a}，《诹吉便览》《协纪辨方书》说迎亲不宜迎着这一方走。`
                  : `太白是按农历日子轮方位的神煞（不是金星），婚期这天${inPlace(tb.a)}，不在八个方向上（《诹吉便览》《协纪辨方书》）；另一部书《星历考原》说${inPlace(tb.b)}。`)}</p>
              </More>
              <More title="要避开的两处怎么来的">
                <p>{tidy(`天狗是旧说里的一个凶星，按春夏秋冬换方位，分七处。书上说新人进门、拜堂不要踏头（说妨公婆）、尾（说妨丈夫）两处；其余几处书上说的是生养的兆头。${res.season}季：`)}</p>
                <div className="dj-table">
                  <table>
                    <caption className="sr">{res.season}季天狗各处方位</caption>
                    <thead><tr><th>部位</th><th>方位</th><th>书上说</th></tr></thead>
                    <tbody>
                      {res.tiangou.map((x) => <tr key={x.part}><td>{tidy(x.part)}</td><td>{dirOf(x.zhi)}<br /><small>{tidy([x.zhi, "位"])}</small></td><td>{tidy(x.note ? tidy(x.note.replace(/^书上说/, '')) : '—')}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
