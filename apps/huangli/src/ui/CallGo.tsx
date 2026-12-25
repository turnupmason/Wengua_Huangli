/** 首页「家里的日子」那一行（r32）：人在国外、记过家里人的，写下次给谁打电话、这边几点，点进去看国内几点、说什么、放进手机日历。别人照旧是 children 那一行。 */
import type { ReactNode } from 'react';
import { callHead, callWhen } from '../services/homePlan';
import { useFamily } from '../services/family';
import { tidyUser, withGo } from './tidy';

export function CallGo({ today, children }: { today: string; children: ReactNode }) {
  useFamily(); // 记了、去掉了家里人，跟着变
  const x = callHead(today);
  return x ? <a href="#/wode?call=1"><b>{tidyUser(`下次给${x.who}打电话`)}</b>{withGo(callWhen(x))}</a> : children;
}
