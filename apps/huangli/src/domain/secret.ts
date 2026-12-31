/**
 * 不想让旁人看见的事（N20-4：早上 8 点在工位旁亮屏「今天辞职」）：辞职、看病、备孕、分手这类。锁屏通知、桌面小组件只说「有件你记下的事」，首页最上面那行倒数也是（N23-2），点开才写全。
 */
import { VAX } from './after';

const RE = /借钱|借出|还钱|欠款|辞职|离职|辞呈|跳槽|看病|就医|看医生|复查|复诊|手术|体检|产检|孕检|住院|试管|备孕|求子|求嗣|流产|人流|分手|离婚|寿衣|寿材|生基/; // 给老人先备着的，老人凑过来看手机难堪（盲审六 x11m-M1、M2）
/** 定过、记过辞职的，新工作哪天入职也别让旁边的同事看见（r24j-6）。 */
const quit = () => { try { return /"(?:n|name)":"(?:辞职|离职)/.test(`${localStorage.getItem('huangli.picked.info.v1')}${localStorage.getItem('huangli.kept.v1')}`); } catch { return false; } };
export const isSecretWord = (name: string, event?: string) => ((event === 'shangren' || name === '入职') && quit()) || (event === 'qiuyi' && !VAX.test(name)) || event === 'jiechu' || event === 'qiusi' || RE.test(name);
/** 自己勾了「不写是什么事」的几件，存叫法（r15-N2）。 */
export const HUSH_KEY = 'huangli.hush.v1';
const hushList = (): string[] => { try { const x: unknown = JSON.parse(localStorage.getItem(HUSH_KEY) ?? '[]'); return Array.isArray(x) ? x.filter((v) => typeof v === 'string') : []; } catch { return []; } };
export const hushed = (name: string) => hushList().includes(name);
export function setHushed(name: string, on: boolean): boolean { const l = hushList().filter((x) => x !== name); try { localStorage.setItem(HUSH_KEY, JSON.stringify([...(on ? [name] : []), ...l].slice(0, 40))); return true; } catch { return false; } }
export const isSecret = (name: string, event?: string) => isSecretWord(name, event) || hushed(name);
/** 只管锁屏、桌面、手机日历：表白、求婚、相亲、复合、约会也不写名字，首页照写（D-0047 第 118 条；约会是同一类，盲审七 y14f-1）。 */
export const isLockWord = (name: string, event?: string) => isSecretWord(name, event) || /表白|告白|求婚|相亲|复合|约会/.test(name) || YUN.test(name) || yunHid(name);
export const offLock = (name: string, event?: string) => isLockWord(name, event) || hushed(name);
/** 看得出怀孕的几样（盲审七 y56f-5、11）：流产过的、还没告诉家里的，锁屏一亮别人就知道了。备孕在上面。 */
export const YUN = /产检|孕检|(?:^|[^备])孕|预产|待产|唐筛|排畸|糖耐|胎心|剖[腹宫]产|催产|月子/;
/** 还怀着时，满月酒、想小名这些也看得出。 */
export const YUN_KID = /满月|百日|周岁|胎头|宝宝/;
/** 「我家」勾着「家有孕妇」，或有还没出生的孩子（和提醒页那颗开关出不出同一个条件）。 */
const pregSaved = () => { try { const { cur = 0, sets = [] } = JSON.parse(localStorage.getItem('huangli.jia.v2') ?? '{}'), j = sets[cur], today = new Date().toLocaleDateString('sv'); return !!j?.pregnant || (j?.kids ?? []).some((k: { birth?: string }) => (k.birth ?? '') > today); } catch { return false; } };
/** 锁屏、桌面、手机日历写不写胎神、预产期：默认写（D-0042 第 6 条、D-0044），自己在「提醒」页打开「锁屏上不写怀孕的事」才不写。 */
export const yunShown = (): boolean => { try { return !/"yun":true/.test(localStorage.getItem('huangli.remind.v1') ?? ''); } catch { return true; } };
/** 怀着、又打开了不写的：这件事的名字哪一种提醒都不写，「锁屏写明」（full）也管不着。 */
export const yunHid = (name: string): boolean => (YUN.test(name) || YUN_KID.test(name)) && pregSaved() && !yunShown();
export const HUSH = '你记下的事';
/** 今天有件你记下的事、明天有件你记下的事、你记下的事还有 7 天。 */
export const hushLeft = (n: number) => (n <= 1 ? `${n ? '明天' : '今天'}有件${HUSH}` : `${HUSH}还有 ${n} 天`);
/** 兜底：别处带出来的叫法也换掉。 */
export const hush = (s: string, names: string[]) => coy(names.reduce((a, n) => (n ? a.split(n).join(HUSH) : a), s), names);
/** 勾了不写领证、婚礼的，「冲新郎」也说破了（r15-N8）。 */
export const coy = (s: string, names: string[]) => (names.some((n) => /婚|领证|嫁|娶/.test(n)) ? s.replace(/新郎|新娘|丈夫|妻子/g, '家里人') : s);
