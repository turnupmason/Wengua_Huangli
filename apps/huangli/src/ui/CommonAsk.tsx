/** 今日页最底下「常问的」（第三十三批 9.06）：外行头一回看黄历最常问的，点开一条看一条；折叠打开了才加载。 */
import { answerOf, COMMON_GROUPS } from '../domain/commonAsk';
import { FoldEnd } from './common';
import { tidy, withGo } from './tidy';
import './common-ask.css';

export default function CommonAsk() {
  return (
    <div className="zl-body ask-list">
      {COMMON_GROUPS.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h4 aria-level={3}>{g.title}</h4>
          {g.asks.map((x) => (
            <details key={x.q} className="zl-item">
              <summary><b>{tidy(x.q)}</b></summary>
              <div className="zl-body">
                <p className="zl-explain">{tidy(answerOf(x))}</p>
                {x.go && x.go.href !== '#/today' && <p><a className="dj-inline" href={x.go.href}>{withGo(x.go.label)}</a></p>}
              </div>
            </details>
          ))}
        </section>
      ))}
      <FoldEnd />
    </div>
  );
}
