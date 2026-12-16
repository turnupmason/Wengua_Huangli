/**
 * 推算「迎亲方位」：新娘属相（「我家」填了两人时带入妻子／新娘的生年）、婚期 → 《诹吉便览》上下车方向、安床坐帐、天狗头尾、太白。逻辑在 domain/yingqin.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { yingqin, type Yingqin } from '../../../domain/yingqin';
import { ZHI } from '../../../domain/ganzhi';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { useJia, yearGz } from '../../../services/jia';
import { ANIMALS, Bad, Form, Live, Spend, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';

type F = { zhi: string; date: string };
/** 二十四山之一（含地支）→ 白话方向，如 巳 → 东南偏南。 */
const inPlace = (x: string) => (x.startsWith('在') ? x : `在${x}`);
const dirOf = (s: string) => menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir;

export default function YingqinTool() {
  const [jia] = useJia();
  const nv = !jia.single && jia.nvBirth ? yearGz(jia.nvBirth, jia.nvTime)?.[1] ?? '' : '';
  const [form, setForm] = useDraft<F>('yingqin', useSaved<F>() ?? { zhi: nv, date: '' }, nv);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Yingqin | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.zhi) {
      setRes(null);
      return fail('zhi', '先选新娘的属相。');
    }
    if (!form.date || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `婚期请选 ${RANGE_SAY}。` : '请先选婚期。');
    }
    ok();
    setRan(form);
    setRes(yingqin(form.zhi, form.date));
  };
  useReplay(run);
  const tb = res?.taibai;
  return (
    <div className="dj-tool">
      <Form
        title="新娘与婚期"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选新娘的属相和婚期，看接亲那天新娘上下车面向哪边、婚床怎么放、拜堂时哪两方不要踩、太白在哪一方。"
        note="只列《诹吉便览》等书上的说法；住楼房、坐汽车的，取同样的方向即可，各家习俗不同的，以当地长辈的讲究为准。"
      >
        <Bad at={at('zhi')}><label>新娘属相{nv && form.zhi === nv ? '（用「我家」里填的生日）' : ''}
          <select value={form.zhi} onChange={(e) => set({ zhi: e.target.value })}>
            {!form.zhi && <option value="">请选择</option>}
            {[...ZHI].map((z, i) => <option key={z} value={z}>属{ANIMALS[i]}</option>)}
          </select>
        </label></Bad>
        <Bad at={at('date')}><label>婚期（公历）<input type="date" value={form.date} min="1901-01-01" max="2099-12-31" onChange={(e) => set({ date: e.target.value })} /><ZhDate value={form.date} /></label></Bad>
      </Form>
      <Live say={res ? '迎亲方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && tb && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`新娘属${ANIMALS[ZHI.indexOf(res.zhi)]}（${res.group}这一组），婚期农历${res.lunarText}，${res.dayGz}日，按节气是${res.season}季。`)}</p>

            <h3 className="dj-h">上车、下车面向{res.jiao}</h3>
            <p className="dj-lead">{tidy(`《诹吉便览》说新娘上轿、下轿都面向${res.jiao}，取「背着本命方」的意思。现在坐车接亲，上车、下车照同一个方向就是。`)}</p>
            <p className="pro-why">{tidy(`书上又说：这一方若正碰上五鬼、死门，改为面向喜神方也可以。婚期这天喜神在${res.xishen}。`)}</p>

            <h3 className="dj-h">安床、坐帐</h3>
            <p className="dj-lead">{tidy(`婚床放在${res.chuang.rooms}，床坐${res.chuang.zuo}向${res.chuang.xiang}，也就是床头靠${dirOf(res.chuang.zuo)}、朝向${dirOf(res.chuang.xiang)}。`)}</p>
            <p className="pro-why">{tidy('「堂房」是旧式院落的正房，「南房」「东房」「西房」是院子南、东、西三面的屋子；楼房里书上没有另说，可按房间所在的方向参考。')}</p>

            <h3 className="dj-h">拜堂不要踩天狗头、尾</h3>
            <p className="dj-lead">{tidy(`书上说新人进门下车、拜堂时，不要踏天狗头、尾所在的方位。${res.season}季天狗头在${res.tiangou[0].zhi}位（${dirOf(res.tiangou[0].zhi)}），尾在${res.tiangou[1].zhi}位（${dirOf(res.tiangou[1].zhi)}）。`)}</p>
            <div className="dj-table">
              <table>
                <caption className="sr">{res.season}季天狗各处方位</caption>
                <thead><tr><th>部位</th><th>方位</th><th>书上说</th></tr></thead>
                <tbody>
                  {res.tiangou.map((x) => <tr key={x.part}><td>{x.part}</td><td>{x.zhi}位<br /><small>{dirOf(x.zhi)}</small></td><td>{x.note ? tidy(x.note) : '没说'}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="pro-why">{tidy('书里有两处看不清的地方，照原样列出：「克子」两字刻在头、尾两名之间，说的是头还是尾看不出；天狗口四季是顺着排的，其余六处都是倒着排，两者不一，书里没有解释。四季按节气分，立春起算春季。')}</p>

            <h3 className="dj-h">太白方</h3>
            <p className="dj-lead">{tidy(tb.a === tb.b
              ? `婚期农历${res.lunarText.replace(/^.*月/, '')}，太白在${tb.a}，书上说迎亲不宜迎着这一方走（《诹吉便览》《协纪辨方书》）。`
              : `婚期这天太白的方位两说：《诹吉便览》《协纪辨方书》说${inPlace(tb.a)}${tb.a === '在天' ? '，不忌' : ''}；《星历考原》引旧历说${inPlace(tb.b)}，书里自己也说「未详孰是」。`)}</p>
          </>
        )}
      </div>
    </div>
  );
}
