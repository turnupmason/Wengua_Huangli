/** 选日子页三个折叠点开才看得见的里头：「关于这件事，先看这几句」、婚嫁「怎么挑、大利月、家里长辈」、坟的朝向和过世的人的生日。画完再取，不占首屏。 */
import type { ReactNode } from 'react';
import { menXiang, SHAN_RING, type EventId } from '../domain/almanacShared';
import { GUA_NIAN, nearYear } from '../domain/guaNian';
import { DALIYUE_NOTE, FEN_ZUO, plainCaution } from '../domain/plain';
import { elderName, familyGz, type Jia } from '../services/jia';
import { FEN_NO_EV } from '../services/pickArgs';
import { FoldEnd } from './common';
import { BirthInput } from './PickJiaCard';
import { animalOf } from './PickView';
import { tidy } from './tidy';

type Ev = EventId | 'all';
/** saidW：搜的那个词；waiting：书上的说明还在取；shuo：书上每个月都一样的话。 */
export function AboutNotes({ event, saidW, placeAsk, member, kaishi, back, li, zqFix, waiting, shuo }: { event: Ev; saidW: string; placeAsk: boolean; member: boolean; kaishi: boolean; /** 出院、回家这类，看的是动身那天 */ back: boolean; li: boolean; zqFix: boolean; waiting: boolean; shuo: string[] }) {
  return (
    <>
      {/* D-0021 第 20 点（B-06、F-18）：开业、签约写明时辰按哪一处排 */}
      {/* 第八轮 X2-4（z2、z3）：「我家」没有店铺时不再说「推荐时辰没有按大门朝向排」（签租房、买车合同用不着店门）；开业照旧说一句怎么加店铺 */}
      {event === 'kaiye' && !placeAsk && member && <p className="alm-src">{tidy('要按店铺（分店）的大门排推荐时辰，在「我家」的「另外的地方」加上店铺、勾「是店铺」就行；住家的朝向不用在这里。')}</p>}
      {event === 'kaiye' && kaishi && <p className="alm-src">{tidy('过年开市：民间习俗正月初四到初八开市，各地不一（有的初五迎财神）；这是习俗，不影响等级。')}</p>}
      {/* 第四轮 F-25、F-29（k4、k7）、F-27（k15）、F-57（k3）、F-71（k17）：这件事看的是哪一步、和别的事怎么配 */}
      {event === 'banjia' && !/宿舍|寝室/.test(saidW) && <p className="alm-src">{tidy('要先装修再入住的，先在「室内装修」（楼房、旧房）或「破土动工」（新建、自建房）里定开工的日子，再挑之后的入宅日子。搬家当天要安床的，安床另看「安床」这件事，两件都合适的日子最好。')}</p>}
      {/* 第五轮 F-20：平常出门不用挑日子 */}
      {event === 'chuxing' && back && <p className="alm-src">{tidy('看的是动身回家那一天。从医院接回来的，医院让哪天出就哪天出，不用挑。')}</p> /* 回家本身就是回来，不说回程（盲审七 y10f-12） */}
      {event === 'chuxing' && !back && <p className="alm-src">{tidy(["看的是出发那一天；", <span className="alm-nw">回程的日子</span>, "也在这里定：先定去的那天，再翻到回来那天点「再加这天，记成返程」。平常出门不用挑日子，这里挑的是出远门、回老家这类讲究的日子；不是好日子也可以照常出门。"])}</p>}
      {/* 1.25.0（D-0021 第 13 点，F-21）：动土装修拆成两件 */}
      {/* 第五轮 A-38：刷墙统一看「室内装修」 */}
      {event === 'dongtu' && <p className="alm-src">{tidy('破土、打地基、新建或自建房开工看这一件，要看房子坐向当年、当月犯不犯煞；楼房、旧房里面装修看「室内装修」；盖房、盖车库这类要立柱上梁的看「修造起房」（整栋拆了重盖也是）。' /* D-0037 Q10 A */)}</p>}
      {/* 第五轮 F-15；第九轮 X1（D-0035 F03 D）：不再借《玉匣记》动土篇 */}
      {event === 'zhuangxiu' && <p className="alm-src">{tidy('只看日子本身和家里人的出生年，不看房子朝向；要破土、打地基、新建的看「破土动工」。古书没有专讲室内装修的，这里不借破土动工的吉日表，挑出的日子和「破土动工」常常不一样。')}</p>}
      {event === 'maifang' && <p className="alm-src">{tidy('买铺位、买车位、买地也看这一件。')}</p>}
      {/* 第六轮 F-85；2026-12-18 查书改：《协纪》卷三十五按「入殓、成服各有礼制，不问阴阳」（下册书页 1238–1239），注译「旧时一般是丧礼后三日开始」；原写「当天或第二天」不对 */}
      {event === 'chengfu' && <p className="alm-src">{tidy(`成服就是穿上孝服，旧礼在入殓之后，在家里办，不看坟的朝向。${li ? '' : '下面照通书的成服吉日排，只供参考。'}`)}</p>}
      {event === 'chuling' && <p className="alm-src">{tidy('除灵就是丧事办完，撤下灵位灵桌。在家里办，不看坟的朝向。')}</p>}

      {/* 第六轮 Q-22（k16）：快捷按钮叫「考试面试」，这里也说面试 */}
      {event === 'kaoshi' && <p className="alm-src">{tidy(["考试、面试的日子和钟点多是对方定的，照常去；这里可以挑报名、动身去考场的日子；当天几点出门，看详情里的时辰；入职报到看", <a className="dj-inline" href="#/pick?e=shangren">「上任入职」</a>, "。"])}</p>}
      {/* 第五轮 F-95：看病页常驻 */}
      {/* 第五轮 F-02：初一、十五拜神不用挑日子 */}
      {event === 'qifu' && <p className="alm-src">{tidy('初一、十五和神诞上香拜神，照习俗当天去，不用挑日子；这里挑的是另外择日的祈福、还愿。')}</p>}
      {event === 'jisi' && !zqFix && <p className="alm-src">{tidy(["给过世的人做七（头七到七七、百日、周年）的，日子按过世那天往后数，是定的，照常办；在", <a className="dj-inline" href="#/tuisuan/zuoqi">「推算 › 做七排期」</a>, "里算出日子，点进来那天会写明「照常办」，再帮你挑时辰。"])}</p> /* 第八轮 R11-6（w6） */}
      {(event === 'saomu' || event === 'jisi') && <p className="alm-src">{event === 'jisi' && '初一、十五和神诞拜神，'}清明、中元、重阳、冬至、除夕按节令{event === 'saomu' ? '上坟' : '祭祖'}的，照习俗当天办，不用挑日子；这里挑的是另外择日<span className="alm-nw">{event === 'saomu' ? '扫墓、修坟' : '拜祭'}的日子。</span></p>}
      {waiting && <p className="alm-src">{tidy('正在取书上的说明…')}</p> /* 先占住这一行，说明到了不把月历顶下去 */}
      {shuo.map((r) => <p key={r} className="alm-src">{tidy(plainCaution(r))}</p>)}
    </>
  );
}

/** own：用的是「我家」这一对时，新人自己的称呼（送亲不点他们）；不是给空。 */
export function HunMore({ coupleSame, couplePicker, songqin, own, jia, todayStr, month, noChun, eldersOpen, noWengGu, noFumu, setElders, hunNote }: { coupleSame: string | null | undefined | false; couplePicker: ReactNode; songqin: string[]; own: string[] | null; jia: Jia; todayStr: string; month: string; noChun: boolean; eldersOpen: boolean; noWengGu: boolean; noFumu: boolean; setElders: (k: 'noWengGu' | 'noFumu', v: boolean) => void; hunNote?: string }) {
  return (
    <>
      {coupleSame && <div className="alm-couple-edit"><p className="alm-src">{tidy(coupleSame)}</p><div className="alm-couple-pick">{couplePicker}</div></div>}
      {/* 补做2（v4-U1、y1-A5）：送亲那句整年一样，收进这一个折叠（标题写明「送亲」），首屏先见日历 */}
      {songqin.map((w) => {
        // 小白通读：只说主说法、怎么做；另一说一句带过，不让人去选、不挂「只提醒」
        const m = /^送亲的人：按新娘的生肖（属(.)）算，属(\S+?)的不去送亲/.exec(w);
        // 第八轮 X2-11（k14）：「我家」里正好属这几样的（妈妈属虎），点名
        const named = m && own ? familyGz(jia, todayStr).filter(([n, gz]) => !own.includes(n) && m[2].split('、').includes(animalOf(gz[1]))).map(([n, gz]) => `${n}属${animalOf(gz[1])}`) : [];
        return <p key={w} className="alm-infoline">{tidy(m ? `送亲的人（女家送亲的亲友）：按新娘的生肖（属${m[1]}）算，属${m[2]}的不去送亲${named.length ? `（${named.join('、')}）` : ''}。不讲究的照常。` /* 第九轮 X11（v11-T5） */ : w)}</p>;
      })}

      <details className="alm-infoline">
        <summary><span>按双方生肖怎么挑</span></summary>
        <p className="alm-src">{tidy('按双方生肖挑，只知道一方的也可以先挑。和新人生肖相冲、相刑的日子不选；对父母公婆不利的月份差一些；有老讲究说新人宜缓的年份只提醒，同样好的日子里排后。出日课单时会按双方生日再细看（羊刃、贵人等），结论可能和这里不一样。')}</p>
        <p className="alm-src">{tidy(["想按两人生日看合不合、哪几个月最好，可以用「", <a className="dj-inline" href="#/tuisuan/hehun">八字合婚</a>, "」。"])}</p>
      </details>
      {/* 第三轮 F-32、F-33：两条说法上的分歧只在这里说一次，默认收起 */}
      <details className="alm-infoline">
        <summary><span>大利月、闽台通书的大忌</span></summary>
        <p>{tidy(DALIYUE_NOTE)}</p>
        <p>{tidy("三杀、披麻、天狗、冲天嗣等，是闽台一派的《剋择讲义》列的嫁娶大忌，官修《协纪辨方书》不忌；碰上的，点开那天，「老讲究」里写着。")}</p>
      </details>
      {/* 第三十三批 9.06：2027、2029 这些农历年里没有立春，长辈会问「寡年能不能结婚」；只说明，不动等级 */}
      {noChun && (
        <details className="alm-infoline">
          <summary><span>{tidy('有人说这一年是「寡年」，能结婚吗')}</span></summary>
          <p>{tidy(`是，${nearYear(`${month}-15`, 0)}就是。能结婚：${GUA_NIAN}`)}</p>
        </details>
      )}
      {/* 1.23.0（F-06）：《玉匣记》「无翁姑或父母者不忌」；措辞温和、放在折叠里 */}
      <details className="alm-elders" open={eldersOpen || undefined}>
        <summary><span>{tidy('家里长辈的情况（选填）')}</span></summary>
        <p className="alm-src">{tidy(["古书说「对公婆不利」「对女方父母不利」的月份，长辈已不在的可以不忌，", tidy(`这些月份就不用避。${!jia.single && !jia.engaged && (jia.birth || jia.nvBirth) ? '这里勾的是新人的父母在不在，和「我家」里的长辈无关。' : ''}`) /* 第六轮 B-29 */])}</p>
        <label><input type="checkbox" checked={noWengGu} onChange={(e) => { setElders('noWengGu', e.target.checked); }} /><span>{tidy('男方父母（公婆）已不在')}</span></label>
        <label><input type="checkbox" checked={noFumu} onChange={(e) => { setElders('noFumu', e.target.checked); }} /><span>{tidy('女方父母已不在')}</span></label>
        {/* 第五轮 B-17：「我家」里填着在世的长辈，提醒核对 */}
        {jia.engaged && <p className="alm-src">{tidy('这两项和「我家」里同步保存。')}</p>}
        {(noWengGu || noFumu) && !!jia.elders?.length && <p className="alm-src">{tidy(["「我家」里还填着长辈（", jia.elders.map((e) => elderName(e, jia.elders!)).join('、'), "）；这里勾了「已不在」只影响婚嫁降不降等，请核对是不是同一家的长辈。"])}</p>}
      </details>
      {hunNote && (
        <details className="alm-infoline">
          <summary><span>{tidy('合婚提示：哪些年份、月份对新人或家里人不利')}</span></summary>
          {hunNote.replace(/；(?=每年农历)/, '。\n').replace(/。(?=年份按立春)/, '。\n').split('\n').map((x) => <p key={x}>{tidy(x)}</p>) /* 年份、月份、怎么算，分开说（盲审四 v03m-10） */}
        </details>
      )}
      <FoldEnd />
    </>
  );
}

/** open：折叠点开过（生日框点开才挂）。 */
export function ZangMore({ event, zang, fen, wangBirth, open, setFen, setWang }: { event: Ev; zang: boolean; fen: string; wangBirth: string; open: boolean; setFen: (v: string) => void; setWang: (v: string) => void }) {
  return (
    <>
      {!FEN_NO_EV.has(event) && (
          <label>
            <span>{tidy(`${FEN_ZUO.replace('）', '，选填）')}：${({ gaizang: '迁坟的填新坟，只修坟的填这座。', shigu: '填要起的这座坟。' } as Partial<Record<EventId | 'all', string>>)[event] ?? ''}墓碑背后那一方。坐北朝南（碑面朝南）就是子山`)}</span>
            <select aria-label="坟背靠的方向（坐山，24 个方向）" value={fen} onChange={(e) => setFen(e.target.value)}>
              <option value="">不知道／不填</option>
              {SHAN_RING.map((s) => <option key={s} value={s}>坐{menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir}、碑面朝{menXiang(s).dir}（{s}山）</option>)}
            </select>
          </label>
      )}
      {/* 第五轮 F-93：改了过世的人，已选的日子仍可用就不跳；跳了要说一声 */}
      {open && <BirthInput label={event === 'anzang' ? '过世的人的生日（选填；填了按过世的人看：正面相冲的日子不选，冲生肖的算差一些）' /* 第八轮 T3.10：读屏名同页面说法 */ : '过世的人的生日（选填；填了按过世的人看，正面相冲的日子不选）'} value={wangBirth || undefined} onChange={(v) => setWang(v)} />}
      {wangBirth && <button type="button" className="alm-jia-clear" onClick={() => setWang('')}>不按过世的人看</button>}
      <p className="alm-src">{tidy(["生日只存在这台设备上；查日子时只把出生年的干支", FEN_NO_EV.has(event) ? '' /* fix16 D-25：成服、除灵不看坟的坐山 */ : `和${FEN_ZUO}`, "发给服务器。", tidy(zang ? '不填就按「我家」里主祭的人看（冲到主祭的人、孝子，当天留意即可）。' : '不填就照常按「我家」的生日看。')])}</p>
    </>
  );
}
