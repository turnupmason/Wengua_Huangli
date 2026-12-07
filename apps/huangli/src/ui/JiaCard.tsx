/**
 * 「我家」资料卡（1.15.0 相主扶山，D-0011）：一家之主生日、妻子生日、房子大门朝向（内部存坐山）。
 * 只存在这台设备；服务器只收推出来的生年干支与坐山。界面只说大门朝哪边，不让用户懂「坐山」。
 * 创始人 2026-12-07：会员按事选日必须先填一家之主生日与大门朝向（更准）；称呼说白话，不说「家长」「女主人」。
 */
import { useState } from 'react';
import { SHAN_RING, menXiang, zhuPlain } from '../domain/almanacShared';
import { useJia, zhuOf, type Jia } from '../services/jia';

/** 大门朝向的度数 → 坐山（背后那一山）。 */
export const shanFromFacing = (deg: number) => SHAN_RING[Math.round((((deg + 180) % 360) + 360) % 360 / 15) % 24];
/** 按大门朝向从北起顺时针排的选项。 */
const OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
const deg = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)}°`;

export function jiaSummary(j: Jia): string {
  const z = zhuOf(j);
  return z ? zhuPlain(z) : '';
}

/** 按事选日要用的两项是否已填。 */
export const jiaReady = (j: Jia) => !!(j.birth && j.shan);

export function JiaCard({ need }: { need?: boolean }) {
  const [jia, save] = useJia();
  const [input, setInput] = useState('');
  const set = (k: keyof Jia, v: string) => save({ ...jia, [k]: v || undefined });
  const sum = jiaSummary(jia);
  const ok = /^\d{1,3}(\.\d+)?$/.test(input) && Number(input) < 360;
  return (
    <details className={`alm-jia${need ? ' is-need' : ''}`} open={need || undefined}>
      <summary>
        <b>我家</b>
        {need ? <span className="alm-jia-must">先填一家之主的生日和大门朝向，才能挑日子</span> : sum ? <span>{sum}（点击修改）</span> : <span className="alm-jia-empty">点击填一家之主的生日和房子朝向</span>}
      </summary>
      <div className="alm-jia-body">
        <p className="alm-jia-note">按老规矩，挑日子要看两样：家里人的出生年，和房子的朝向。装修动土主要看房子朝向，结婚、开业、出行、搬家主要看人。填了才挑得准。生日只存在这台设备上，不上传。</p>
        <label>
          <span>一家之主的生日（必填）</span>
          <input type="date" value={jia.birth ?? ''} required onChange={(e) => set('birth', e.target.value)} />
          <small className="alm-jia-small">家里谁当家就填谁；一般填丈夫（孩子的爸爸）。单身就填自己。</small>
        </label>
        <label>
          <span>一家之主的出生时刻（选填）</span>
          <input type="time" value={jia.time ?? ''} onChange={(e) => set('time', e.target.value)} />
          <small className="alm-jia-small">只有生日正好是立春那天才用得上，其他人不用填。</small>
        </label>
        <label>
          <span>妻子的生日（选填）</span>
          <input type="date" value={jia.nvBirth ?? ''} onChange={(e) => set('nvBirth', e.target.value)} />
          <small className="alm-jia-small">一家之主的妻子（孩子的妈妈）。安床、安灶按古法看她的出生年。单身，或一家之主本人是女性，就空着不填。</small>
        </label>
        <div className="alm-jia-compass">
          <span className="alm-jia-label">房子大门朝哪个方向（必填）</span>
          <p>站在屋里，面朝大门往外看，打开手机指南针，把看到的度数填进来（住公寓的，量自家大门）：</p>
          <input inputMode="decimal" placeholder="例如 175" value={input} onChange={(e) => setInput(e.target.value)} aria-label="大门朝向度数" />
          <button type="button" disabled={!ok} onClick={() => set('shan', shanFromFacing(Number(input)))}>确定</button>
          <p className="alm-jia-small">手机拿平，离开铁器、电器一米以上，读数稳定了再记；用指南针默认的读数即可。</p>
        </div>
        <label>
          <span>也可以直接选</span>
          <select value={jia.shan ?? ''} onChange={(e) => set('shan', e.target.value)}>
            <option value="">不填</option>
            {OPTIONS.map((s) => {
              const m = menXiang(s);
              return <option key={s} value={s}>大门朝{m.dir}（{deg(m.from)}–{deg(m.to)}）</option>;
            })}
          </select>
        </label>
        {sum && <button type="button" className="alm-jia-clear" onClick={() => save({})}>清除我家资料</button>}
      </div>
    </details>
  );
}
