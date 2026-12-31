/**
 * 搜索框里几样家常问话，整句字字都认得才答（多一个不认得的字都给空，照旧往下认）：
 * 病哪天能好、两个人合不合、属什么的这一年怎么样、哪天是黄道日。原来不是说没找到，就是答到白事、答到年底那两天去（盲审三 t27m）。
 */
import { EVENT_GROUPS, type EventId } from './almanacShared';
import { askDays } from './askSpan';
import { toJian } from './jianti';
import { lichunDay, lichunYear } from './lichun';
import { addDays, iso, md } from './searchDays';
import { oneYear, type Go } from './searchTerms';

export interface HomeAns { none: string; hits: { id: EventId }[]; link?: Go; more?: Go[]; extra?: { days: string[]; say: string; dao: true } }

/** 长的词先认；整句拿掉认得的词，一个字都不剩才算 */
const all = (...ws: string[]) => { const re = new RegExp(ws.join(' ').split(' ').sort((a, b) => b.length - a.length).join('|'), 'g'); return (q: string) => !!q && !q.replace(re, ''); };
const ME = '我们 咱们 俺们 我 咱 俺 家里 家 自己';
const KIN = '老伴儿 老伴 老头子 老头 老太婆 老婆子 老公 老婆 丈夫 妻子 爱人 媳妇 对象 男朋友 女朋友 男友 女友 爸爸 妈妈 老爸 老妈 爸妈 爸 妈 父母 父亲 母亲 爹 娘 公公 婆婆 公婆 岳父 岳母 老丈人 丈人 丈母娘 儿媳妇 儿媳 女婿 爷爷 奶奶 爷 奶 外公 外婆 姥姥 姥爷 小孩子 孩子 小孩 宝宝 娃 儿子 女儿 闺女 外孙女 外孙 孙子 孙女 哥哥 哥 姐姐 姐 弟弟 弟 妹妹 妹 叔叔 伯伯 姑姑 舅舅 阿姨 老人家 老人 老爷子 老太太 家里人 家人 朋友';
const FILL = '的 了 这 那 个 几 能 会 可以 才 还 要 到底 在 啊 呢 呀 吗 么 嘛 吧 也 都 是 不 这次 这回 现在 请问 想问 问一下';
const SICK = '老毛病 毛病 病情 病 生病 发高烧 发烧 高烧 低烧 感冒 咳嗽 流感 肺炎 新冠 甲流 拉肚子 腹泻 呕吐 吐 头晕 眩晕 血压高 高血压 疼 痛 肿 发炎 骨折 扭 崴 摔 一跤 伤口 伤 中风 脑梗 后遗症 手术 开刀 刀口 住院 化疗 放疗 过敏 湿疹 疹子 水痘 不舒服 身体 身子 腿 脚 手 腰 背 膝盖 胳膊 眼睛 耳朵 牙齿 牙 胃 肚子 心脏 胸口 肺 肾 脖子 颈椎 肩膀 骨头 嗓子 皮肤 关节 头';
const WHEN = '哪一天 哪天 哪日 啥时候 什么时候 几时 何时 要多久 多久 多长时间 多少天 几天 几号';
const WELL = '好起来 好利索 好转 好全 好透 好 痊愈 康复 恢复 见好 消肿 退烧 下床 下地 走路 治好 养好 彻底 完全 做完 做 开完 以后 之后 后 完 刚';
const illAll = all(ME, KIN, FILL, SICK, WHEN, WELL), sickAll = all(ME, KIN, FILL, SICK, '怎么办 咋办 怎么弄 咋弄 有点 老 总 一直 突然 刚'), has = (ws: string) => new RegExp(ws.split(' ').join('|'));
const IS_WHEN = has(WHEN), IS_SICK = has(SICK), IS_KIN = has(KIN), IS_WELL = /好|痊愈|康复|恢复|退烧|消肿|下床|下地|走路/;
/** 「手术哪天好」问的是挑哪天去做，不是哪天能好 */
const PICK_DAY = /看病|手术|开刀|住院|化疗|放疗|牙/, HEAL = /能|会|才|后|恢复|康复|痊愈/;
/** 说治不好的、撑不住的不在这里答，照旧听口气 */
const DOWN = /好不|治不|不好|不能好|不会好(?!.*[吗呢么])/;

const HEHUN: Go = { href: '#/tuisuan/hehun', label: '看我俩合不合（八字合婚）' }, SUYAO: Go = { href: '#/tuisuan/suyao', label: '宿曜：两人合不合，填两人的生日就有' };
const pairAll = all(ME, KIN, FILL, '帮我 看看 算算 看 算 他 她 和 跟 与 同 俩 两个人 两人 两口子 生辰八字 八字 生辰 属相 生肖 命 合不合适 合不合得来 合不合 合得来 合适 般配 配不配 般不般配');

const yearAll = all(ME, KIN, FILL, '属 人 年 运气 运势 运程 财运 流年 怎么样 怎样 咋样 如何 好不好 好 犯不犯 犯 冲 太岁 顺不顺 顺利 顺 有没有 有');
const REL: Record<string, number> = { 今年: 0, 这一年: 0, 明年: 1, 来年: 1, 后年: 2 };

const daoAll = all(FILL, WHEN, '帮我 看看 看 黄道吉日 黄道日 有没有 有 是不是 最近 近期 接下来 往后 下一个 哪 些 日子 日 天 多少 查 查查 我 家 想 知道 最 近');

const rowAll = all(ME, KIN, FILL, WHEN, '和 跟 与 俩 两口子 夫妻 今天 明天 最近 天天 每天 老是 总是 老 总 经常 吵架 吵嘴 拌嘴 斗嘴 宜不宜 适不适合 适合 宜 忌 风水不好 风水 不好 有问题 出问题 问题 有 有没有 怎么办 咋办 怎么回事 为什么 为啥 因为');

export function homeAsk(said: string, now: Date): HomeAns | null {
  const q = toJian(said).replace(/[？?！!。，,、~～…\s]+/g, ''), today = iso(now);
  if (q.length < 4 || q.length > 24) return null;
  // 病哪天能好：人还在养病，只说病，白事一个字不提
  if (illAll(q) && IS_WELL.test(q) && (IS_WHEN.test(q) || /[吗么嘛]$|能不能|会不会/.test(q)) && (IS_SICK.test(q) || IS_KIN.test(q)) && (!PICK_DAY.test(q) || HEAL.test(q)) && !DOWN.test(q.replace(/[好能会]不[好能会]/g, '')))
    return { none: '哪天能好，黄历算不出来，听医生的，好好养着。想挑哪天去看病、复查，点下面。', hits: [{ id: 'qiuyi' }] };
  if (sickAll(q) && IS_SICK.test(q) && /怎么办|咋办|怎么弄|咋弄/.test(q)) return { none: SEE_DOCTOR, hits: [] };
  if (/合不合|合得来|(?:^|[^不])合适|般配|配不配/.test(q) && /[和跟与同俩]|两个?人|两口子|我们|咱们|八字|属相|生肖/.test(q) && pairAll(q)) return { none: '两个人合不合，填两人的生日就有。只是老书上的说法，日子怎么过还看两个人。', hits: [], link: HEHUN, more: [SUYAO] };
  // 吵架：不推约会的日子，也不怪风水。问哪天和好、挨了打的不在这里
  if (/吵架|吵嘴|拌嘴|斗嘴/.test(q) && rowAll(q)) return { none: '吵架不看日子，也不怪风水。先都歇一歇，等气消了再坐下来说。', hits: [] };
  // 属什么的问一年：答犯不犯太岁；年底问今年的，说清还剩几天，把明年也说了
  const a = /属([鼠牛虎兔龙蛇马羊猴鸡狗猪])/.exec(q)?.[1], y = /今年|明年|来年|后年|这一年|(20\d\d)年?/.exec(q);
  if (a && y && /运|样|好|太岁|顺|冲|流年|如何/.test(q) && yearAll(q.replace(y[0], '').replace(`属${a}`, ''))) {
    const y0 = lichunYear(today), at = y[1] ? Number(y[1]) : y0 + REL[y[0]], end = lichunDay(y0 + 1), left = Math.round((Date.parse(end) - Date.parse(today)) / 864e5);
    const next = at === y0 && left <= 60 ? `照老黄历，这一年到${md(addDays(end, -1)).replace(/（.*/, '')}为止，只剩 ${left} 天；${oneYear(a, y0 + 1)}` : '';
    return { none: `${oneYear(a, at)}${next}老黄历只看犯不犯太岁，不算一年的运气。`, hits: [], link: { href: `#/tuisuan/benming?y=${at}`, label: '填出生年，看这一年哪几天要小心' } };
  }
  // 哪天是黄道日：把那几天列出来；大事还要按事挑
  if (/黄道吉?日/.test(q)) {
    const asked = askDays(said, today, 31), rest = toJian(asked ? asked.say.split('，').reduce((s, x) => s.replace(x, ''), q) : q);
    if (daoAll(rest) && (asked || /哪|几|时候|时|近|有|是不是|下一个|往后|接下来|[吗么]$/.test(rest))) return {
      none: '黄道日是老说法里吉神当值的日子，讨个吉利。大事能不能办，还要看是什么事，在下面点一件。', hits: EVENT_GROUPS[0].ids.slice(0, 8).map((id) => ({ id })),
      extra: { days: asked?.days ?? Array.from({ length: 31 }, (_, i) => addDays(today, i)), say: asked?.say ?? '往后一个月', dao: true },
    };
  }
  return null;
}
/** 身上的事，先叫人去医院（searchAsk.ts 同一句）；页面见了它摆听医生的那张，带急救电话 */
export const SEE_DOCTOR = '身体的事别等，先去医院，急的打急救电话。不用看日子。';
