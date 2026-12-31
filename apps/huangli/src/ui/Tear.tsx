/** 桌面小组件「撕历」的小样：照 ios/App/HuangliWidget/Tear.swift 画的今天这一页，不用图片。只在 App 里出（网页放不了小组件）。 */
import { nowClock } from '../domain/almanacShared';
import { follow } from '../domain/lang';
import { lunarOf } from '../domain/lunarLite';
import { dayCn, MON_CN } from '../domain/lunarNext';
import { putAsk, readAsk } from '../services/homeLine';
import { useTick } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { withGo } from './tidy';
import './tear.css';

export function Tear() {
  useTick('huangli:lang'); // 换了字形当场跟着换（盲审六 x47m-12）
  const d = nowClock().day, l = lunarOf(d), up = (s: string) => <span>{[...s].map((c, i) => <i key={i}>{c}</i>)}</span>;
  return (
    <span className="tear" aria-hidden="true">
      <b>{Number(d.slice(5, 7))}月</b>
      <span>{up(follow(`${l.m < 0 ? '闰' : ''}${MON_CN[Math.abs(l.m) - 1]}月${dayCn(l.d)}`)) /* 一字一格，先整句转好再拆（繁体写「十一月廿二」） */}<strong>{Number(d.slice(8))}</strong>{up(`星期${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`)}</span>
      <em><i>宜</i><i>忌</i></em>
    </span>
  );
}
/** 定好日子的卡上、今日页「我的事」末尾，点过就不再出（r31i-3：藏在提醒页最底下一行灰字里，没人看得到；创始人 2026-12-29：不点设置都找不到）。 */
export function TearGo() {
  if (!hasNativeBridge() || readAsk().desk) return null;
  return <a className="tear-go" href="#/tixing?to=desk" onClick={() => putAsk('desk', 'x')}><Tear /><span>{withGo('放一张到桌面，每天自\u2060己换页')}</span></a>;
}
