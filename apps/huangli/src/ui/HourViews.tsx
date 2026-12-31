// 仅今日和按事项查看时辰时使用，普通月历不加载时辰盘及其解释。
import { useState, type ReactNode } from 'react';
import { chosenZone, localDay, overseas, type ZiliaoHour } from '../domain/almanacShared';
import { thatYear } from '../domain/calendarShare';
import { plainXz } from '../domain/plain';
import { say } from '../domain/say';
import { onDesk } from '../services/deviceZone';
import { scrollBehavior } from './motion';
import { land } from './stay';
import { useSeenJia } from './toldJia';
import { WhereLine, ZoneSelect } from './common';
import { tidy } from './tidy';
import { hourLead, hourWhy, jieClock, jieTag, pplText, type HourPeople, type XzName } from '../domain/hourSay';

/** 时辰盘里按你家算的那几条译成白话。 */
/** 「看依据」里的一条：你家项写成白话；白话里已写明是谁（你、称呼、新娘……）就不再冠「你家：」。 */
const markText = (x: string, single?: boolean, name?: XzName) => {
  if (!x.startsWith('你家：')) return x;
  const t = name ? name(x.slice(3)) : plainXz(x.slice(3), single);
  // 第二次回归 C 新发现：白话里已换成人名（与不带称呼的说法不同，如「和Amy的出生年相克」）的也不冠
  return single || t !== plainXz(x.slice(3), single) || /（属.）|新娘|新郎|丈夫|妻子|女主人|主祭的人|过世的人|坟|「/.test(t) ? t : `我家：${t}`;
};

// ---------------------------------------------------------------- 十二时辰（今日页与选日子共用）

const verdictClass = (v: string) => (v === '大凶' ? 'is-xiong is-daxiong' : v === '凶' ? 'is-xiong' : v === '平' ? 'is-ping' : v === '次吉' ? 'is-mixed' : v === '大吉' ? 'is-ji is-daji' : 'is-ji');

/** 十二时辰综合吉凶格：一眼看哪个时辰好。now：当前时辰的地支（今日页看今天时标「现在」，第三轮 H-08）。 */
/** 整个时辰都在交节前（仍属上个月，不能用）；跨交节的只前一段不能用。 */
/** 格里小标：一格只放得下三个字，名字长的、不止一位的写「冲家人」（全名读屏和下面「避开」栏有）。 */
const chongTag = (who: string) => (who.length > 2 ? '冲家人' : `冲${who}`);
const preOff = (h: ZiliaoHour) => jieTag(h) === '交节前，按上月';
/** off：盘上标吉、这件事另有忌不推荐的时辰（fix15 T3：婚嫁逢孤辰寡宿的未时，盘上写「吉」、文字说不能用，两处对不上）。 */
/** chong：冲到我家主事的人的时辰（第八轮 D4，今日页传）：格子标「冲某」、不着绿色，和下面「避开」栏、好时辰一句对上。 */
/** far：盘上标吉、但出远门要避开的时辰（今日页传，第十轮复测 p07-6：绿框「次吉」，只扫一眼盘的人照样会踩）。 */
/** go：填了几点出家门的，那个时辰（r08-N4：盘上不写「避开」，和盘下那句对上）。 */
/** tap：今日页点哪一格，盘下面就出那个时辰的说明；再点收起（读屏、键盘走下面「每个时辰为什么」，同一份）。 */
/** 说明出来时露全，不只露一行标题（盲审六 x43f-L3）；本来就看得见的不动。 */
const showAll = (el: HTMLElement | null) => { if (el) land(() => el.scrollIntoView?.({ block: 'nearest', behavior: scrollBehavior() })); };
/** cut：首句说理发挑的那几个时辰：盘上按平常办事算的「避开」「凶」管不到理发，这格写「可理发」（r12j-1、r17j-2）。 */
export function HourClock({ hours, caption, now, off, chong: chong0, far, go, tap, cut, back }: { /** 好时辰都和新人不合时，退一步用的那个：和推荐卡同一个，不标「不推荐」（盲审五 w33m-3） */ back?: string; cut?: string[]; tap?: boolean; go?: string; hours: ZiliaoHour[]; caption: ReactNode; now?: string; off?: Set<string>; chong?: Map<string, string>; far?: Set<string> }) {
  const chong = go && chong0?.has(go) ? new Map([...chong0].filter(([z]) => z !== go)) : chong0;
  const [on, setOn] = useState(''), hit = hours.find((h) => h.zhi === on);
  const farTag = (h: ZiliaoHour) => h.zhi !== go && !!far?.has(h.zhi); // 名单在 hourSay farAvoid，一处算
  const hitMe = (h: ZiliaoHour) => !!chong?.has(h.zhi) && !cut?.includes(h.zhi) && !preOff(h); // 冲到自己人的：红框，等级照画，不当「不算」的灰格
  const nowAt = hours.findIndex((h) => h.zhi === now); // 过了的淡一点，还能用的才抢眼（000-3）
  return (
    <>
      <p className="zl-cap">{tidy(caption)}</p>
      {tap && <span className="sr" role="status">{hit ? `${hit.zhi}时，${plainLead(hourLead(hit, off?.has(hit.zhi)))}，说明在十二格下面` : ''}</span> /* 点了哪格，结论念出来（盲审三 t20m-L6） */}
      <ol className={`zl-clock${tap ? ' is-tap' : ''}`} aria-label="十二时辰吉凶">
        {hours.map((h, k) => {
          const at = jieTag(h) && !preOff(h) ? jieClock(h)?.at ?? '' : '', plain = !chong?.has(h.zhi) && !off?.has(h.zhi) && !/凶/.test(h.verdict);
          const word = chong?.has(h.zhi) && !preOff(h) && !/凶/.test(h.verdict) ? cut?.includes(h.zhi) ? '可理发' : '避开' : off?.has(h.zhi) && !preOff(h) ? (h.zhi === back ? '退一步' : '不推荐') /* 第十轮 p11-5、p12-7、p07-5：这件事不推荐的，格子降色、不再写「大吉」 */ : preOff(h) ? '不算' /* 格里只说不算；按上个月排的等级（D-0035 F20）点开这格就有（004-2：又不算又大吉，看不懂） */ : h.verdict;
          const from = plain && /^\d+:\d\d$/.test(at) ? at : ''; // 跨交节、后半段能用的，钟点直接从交节写起，不另贴标签把整排撑高
          return (
          <li key={h.zhi} data-on={h.zhi === on || undefined} onClick={tap ? () => setOn(h.zhi === on ? '' : h.zhi) : undefined} data-lv={preOff(h) ? '平' : hitMe(h) && !/凶/.test(h.verdict) ? '凶' : h.verdict} className={`${hitMe(h) ? 'is-chong ' : ''}${verdictClass(preOff(h) || (cut?.includes(h.zhi) && chong?.has(h.zhi)) ? '平' : h.verdict)}${h.zhi === now ? ' is-now' : ''}${now && k < nowAt ? ' is-gone' : ''}${jieTag(h) && !preOff(h) && !from && h.zhi !== now && h.zhi !== go ? ' is-pre' : ''}${preOff(h) || (off?.has(h.zhi) && !jieTag(h) && !hitMe(h)) ? ' is-off' : ''}`} aria-current={h.zhi === now ? 'time' : undefined}>
            {h.zhi === go && h.zhi !== now && <><i className="zl-now is-far" style={{ color: 'var(--mo)' }} aria-hidden="true">你走时</i><span className="sr">（你走的时候）</span></>}
            {h.zhi === now && <i className="zl-now">{h.zhi === go ? '你走时' : '现在'}</i> /* 两样写在一个小标里比格子还宽，压到隔壁；另一样写在格子里（2026-12-24） */}
            {/* 第五轮 A-20：交节前的时辰标出来（按上个月，不进推荐），免得只看到「大吉」 */}
            {h.zhi !== now && h.zhi !== go && jieTag(h) && !preOff(h) && !from && <i className={`zl-now is-pre${chong?.has(h.zhi) || off?.has(h.zhi) || /凶/.test(h.verdict) ? '' : ' is-ok'}`} aria-hidden="true">{chong?.has(h.zhi) ? chongTag(chong.get(h.zhi)!) : off?.has(h.zhi) ? '不推荐' : /凶/.test(h.verdict) ? '跨交节' : <><span className="nobr">{jieClock(h)?.at ?? '交节'}</span>{' '}<span className="nobr">后可用</span></> /* 走查 2026-12-20：窄格里折成「22:10／后可用」两行，不溢出；第九轮 RF5：钟点后留空格 */}</i>}
            {h.zhi !== now && !jieTag(h) && chong?.has(h.zhi) && <i className="zl-now is-pre" aria-hidden="true">{chongTag(chong.get(h.zhi)!)}</i>}{/* 名字长的写「冲家人」，不横跨两格，也不出省略号；整个名字读屏和下面「避开」栏里有 */}
            <b aria-hidden={tap /* 能点的格子，钟点、等级都写进按钮的名字里，不散着再念一遍（盲审七 y20m-2） */}>{tidy([h.zhi, "时"])}</b>
            {/* 第六轮 C-19：交节当天的子时是前一天 23 点起 */}
            <span aria-hidden={tap} style={from ? { letterSpacing: '-.04em', whiteSpace: 'normal' } : undefined}>{from ? `${from} 起` /* 最窄屏超大字放不下，「起」换到下一行，不顶出格子 */ : h.zhi === '子' ? <><span className="sr">前一天 </span>23–1</> /* 格里只留钟点，不把整排撑高（盲审六 x23f-17）；点开那格、「每个时辰为什么」写着前一天 */ : h.range.replace(/ ?点/, '')}</span>
            {/* 第六轮 C-20 原写「不用」；第八轮 F20（创始人选 B）：交节前的格子写按上个月重判出来的等级（服务器已按旧月算），仍灰着、不进推荐 */}
            {/* 第九轮 D4（w1-B2）：冲到家里人的时辰格里不再写「大吉」，写「避开」 */}
            <em aria-hidden={tap}>{word}</em>
            {/* 第九轮 U6（x11-B3）：上面的小签只给眼睛看，读屏、复制在本格最后读「（冲你）」，不再像是上一格的 */}
            {/* 第十一轮 r03-7：夜里打开「现在」那格是红底「大凶」，要出门的人发怵；D-0042（r03-3）：标了跑长途避的也写 */}
            {h.zhi === now && chong?.has(h.zhi) && <small className="zl-ok is-heed">{chongTag(chong.get(h.zhi)!)}</small> /* 「冲你」不被「现在」盖掉（N10-2） */}
            {h.zhi === now && h.zhi === go && far?.has(h.zhi) && <small className="zl-ok is-heed">长途避</small> /* 你走的正是要避开的，不能盖掉（N12f-3） */}
            {cut?.includes(h.zhi) && !(chong?.has(h.zhi) && !/凶/.test(h.verdict)) ? <small className="zl-ok">可理发</small> : h.zhi === now && /凶/.test(h.verdict) && !preOff(h) && <small className="zl-ok">避大事</small>} {/* 出远门要避开哪几个钟点，写在盘下「出远门」那行，格里只留等级（003-4） */}
            {h.zhi === go && !(h.zhi === now && /凶/.test(h.verdict)) && !!far?.has(h.zhi) && <small className="zl-ok">照常走</small> /* 盘上大吉、下面又说要避开，这格给个准话（r08-32-6） */}
            {farTag(h) && (go && !(now && k < nowAt) ? <small className="zl-ok is-heed">长途避</small> /* 那天要出车的，首句叫他避开的那格直接标上（盲审六 x25f-4） */ : <span className="sr">（跑长途避开）</span>)}
            {h.zhi !== now && (jieTag(h) || chong?.has(h.zhi)) && <span className="sr" aria-hidden={tap && !jieTag(h)}>（{jieTag(h) ? (preOff(h) ? '交节前' : chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : off?.has(h.zhi) ? '不推荐' : /凶/.test(h.verdict) ? '跨交节' : `${jieClock(h)?.at ?? '交节'} 后可用`) : chong?.has(h.zhi) ? `冲${chong.get(h.zhi)}` : h.zhi === back ? '退一步可用' : '不推荐'}）</span>}
            {tap && <button type="button" className="zl-tap" aria-expanded={h.zhi === on} aria-label={`${h.zhi}时，${from ? `${from} 起` : h.range}，${word}${chong?.has(h.zhi) && !jieTag(h) ? `，冲${chong.get(h.zhi)}` : ''}${h.zhi === now ? '，现在' : now && k < nowAt ? '，已过' : ''}，看原因`} /> /* 盖住整格，点了冒到上面那个 onClick；读屏、键盘也开得了（盲审 s20） */}
          </li>
          );
        })}
      </ol>
      {hit && <div key={hit.zhi} ref={showAll} className="zl-hit"><HourList hours={[hit]} off={off} chong={chong} cut={cut} back={back} /></div>}
      {/* 第四轮 O-10：时辰几点是当地钟点 */}
      {/* 第六轮 D-0023 第 14 点（O-02）：「当地」一律指手机所在地；海外替国内的家人办事，按北京时间对着办 */}
      {/* 第六轮回归 O-02（D-0023 第 14 点）：人在海外，可选办事地；选了国内，时辰、交节前后都按北京时间排，写「办事地（北京时间）」 */}
      {(overseas() || chosenZone()) && <WhereLine />}
      <details className="zone-settings"><summary><span>{tidy(overseas() || chosenZone() ? '更换办事地时区' : `钟点按${onDesk() ? '这台电脑' : '这台设备'}上的时间，在海外的点这里换` /* 西藏、新疆的也不用折算（N18-6） */ /* 2026-12-16 小白通读：国内用户不用管，先说是给谁的 */)}</span></summary><ZoneSelect /></details>
    </>
  );
}

/**
 * 逐时说明：每个时辰先一句白话结论（hourSay）；黄黑道、各书宜忌、吉神凶神、别家说法收进「看依据」
 * （第二轮试用 n1、n2、u4：每个时辰 5–10 行，读到午时就放弃了）。
 */
/** 今日页逐时那句说的是大事：盘上「现在」那格写着「避大事」，点开也这么说（32k-4：一处可出门、一处别用）。选日子那边说的是定好的那件事，照旧。 */
const plainLead = (s: string, ev?: boolean) => (ev ? s : s.replace(/ 点别用$/, ' 点大事别用，小事照常').replace(/ 点不宜，避开$/, ' 点大事避开，小事照常'));
/** 凶的时辰写明几部书怎么说：只列一条黑道，看不出酉时为什么比亥时重（盲审三 t30f-3）。 */
export const votesSay = (h: Pick<ZiliaoHour, 'verdict' | 'yiBy' | 'jiBy'>): string => (h.verdict === '大凶' && h.jiBy.length > 2 && !h.yiBy.length ? `${h.jiBy.join('')}都说忌，没有一部说宜，所以是大凶。` : h.verdict === '凶' && h.jiBy.length && h.yiBy.length ? `${h.jiBy.join('')}说忌，${h.yiBy.join('')}说宜，所以是凶，没到大凶。` : '');
/** 第十轮 p07-11：选日子里只先摊开推荐的几个时辰，其余一行一个、点开再看；今日页不传 rec，照旧全摊开。 */
const HourItem = ({ open, head, children }: { open: boolean; head: ReactNode; children: ReactNode }) => (open ? <li>{head}{children}</li> : <li><details className="zl-hfold"><summary>{head}</summary>{children}</details></li>);
/** name：「你家」项写明是谁（第四轮 C-09；选日子传，今日页没有「我家」不传）。 */
/** rec：推荐的几个时辰（第二次回归 C-15：推荐了就不再写「介意的可避开」）。 */
/** chong：冲到家里谁（今日页传）：和格子上的「避开」同一句，不再写「很好」。 */
export function HourList({ hours, name, ppl, shop, rec, off, chong, cut, back, at }: { /** 今日页看的那天：不在今年的，「今年太岁」写哪一年（选日子整页另有一道） */ at?: string; back?: string; cut?: string[]; chong?: Map<string, string>; hours: ZiliaoHour[]; name?: XzName; ppl?: HourPeople; shop?: string; rec?: Set<string>; /** 这件事不推荐的时辰，和时辰格子同一份。 */ off?: Set<string> }) {
  const [jia] = useSeenJia(), yr = (t: string) => (at ? thatYear(t, at, localDay()) : t), shun = (h: ZiliaoHour) => !preOff(h) && !!chong?.has(h.zhi) && !/凶/.test(h.verdict);
  return (
    <ol className="zl-hours">
      {hours.map((h) => {
        const more = [...new Set([...h.ref, ...h.other].map(say))].filter((x) => x && !/^(值时的星宿|这个时辰轮到的九星)：|别的书不认|《协纪辨方书》不取/.test(x)); // say 清空的（同名目的另一种推法）不列；2026-12-17：只报星名、别的书都不认的也不列
        return (
          <HourItem key={h.zhi} open={!rec?.size || rec.has(h.zhi)} head={
            <p className="zl-hhead">
              <b>{tidy([h.zhi, "时"])}</b>
              <span>{h.zhi === '子' ? '前一天 23–1 点' : h.range}</span>
              {/* D-0021 第 6 点（C-12）：交节前的时辰标出来 */}
              {jieTag(h) && <small>{tidy(preOff(h) ? '交节前' : jieTag(h)) /* 走查 2026-12-20 C1：「按上月」由下面正文说，标题不重复 */}</small>}
              {/* 第六轮回归 C-20：整个在交节前的仍属上个月，不写「大吉」 */}
              <em className={verdictClass(preOff(h) || off?.has(h.zhi) || shun(h) ? '平' : h.verdict)}>{preOff(h) ? '不算' : shun(h) ? (cut?.includes(h.zhi) ? '可理发' : '避开') : off?.has(h.zhi) ? (h.zhi === back ? '退一步可用' : '不推荐') : h.verdict}</em>
            </p>}>
            <p className="zl-say">{tidy([<b>{tidy(shun(h) ? `冲${chong!.get(h.zhi)}，${cut?.includes(h.zhi) ? '理发能用，大事' : ''}避开；` : `${plainLead(hourLead(h, off?.has(h.zhi)).replace(/^交节前(?=按上个月算)/, ''), !!name)}：`)}</b>, shun(h) ? tidy(`不冲的人照「${h.verdict}」用：`) : '', tidy(yr(hourWhy(h, name, ppl, shop, !!rec?.has(h.zhi))).replace(/。$/, !shun(h) && !preOff(h) && chong?.has(h.zhi) ? `；又冲${chong.get(h.zhi)}。` : '。'))])}</p>
            <details className="zl-hmore">
              <summary>看依据</summary>
              <p className="zl-yi">{tidy(`${h.dao}：${h.yi}`)}</p>
              {votesSay(h) && <p className="zl-yi">{tidy(votesSay(h))}</p>}
              {(h.good.length > 0 || h.bad.length > 0 || h.notes.length > 0) && (
                <ul className="zl-marks">{/* 走查 2026-12-20：标签和正文各占一格；原来正文被 tidy 拆成几块，句尾那块掉到下一行顶到标签下面 */}
                  {/* 第六轮回归 C-04：白话相同的只列一次；C 新发现：已写明是谁的不再冠「你家：」 */}
                  {[...new Set(h.good.map((x) => say(markText(x, jia.single, name)).replace(/[卯辰巳午未申]/.test(h.zhi) ? '夜里的阴贵' : '白天的阳贵', (s) => s.slice(3)) /* 大下午写「夜里的阴贵」，看着像用错了（盲审七 y49m-11） */))].map((x, i) => <li key={i} className="is-ji"><i>吉</i><span>{tidy(x)}</span></li>)}
                  {[...new Set(h.bad.map((x) => yr(say(markText(x, jia.single, name)))))].map((x, i) => <li key={i} className="is-xiong"><i>凶</i><span>{tidy(x)}</span></li>)}
                  {[...new Set(h.notes.filter((x) => !(/^交节注意：/.test(x) && jieTag(h)) && !(/^时刑注意：/.test(x) && h.bad.some((b) => b.startsWith('时刑')))) /* 2026-12-17：上面标签、「凶」一行已说 */.map(say))].map((x, i) => <li key={i} className="is-notice"><i>注意</i><span>{tidy(pplText(x.replace(/^[^：]*注意：/, ''), ppl, shop))}</span></li>)}
                </ul>
              )}
              {/* 只作参考、不算进去的再折一层，不和算进去的依据混在一起（第三轮 C-15，y1、n1） */}
              {more.length > 0 && (
                <details className="zl-hmore">
                  <summary>{tidy("别的书还说")}</summary>
                  <ul className="zl-more">{more.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ul>
                </details>
              )}
            </details>
          </HourItem>
        );
      })}
    </ol>
  );
}
