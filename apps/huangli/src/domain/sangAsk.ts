/**
 * 家里有丧事、去送别人的（盲审七 y51m-1～3、y27f-5）：讣告、白包、花圈、丧假、吊唁都不用挑日子，说清哪天之前弄好，底下带出殡、安葬。
 * 整句对得上才算，多说一句别的照旧往下认。
 */
import type { EventId } from './almanacShared';
import { toJian } from './jianti';
import type { Go } from './searchTerms';

const ACT = '^(?:我|我们|家里|想|要|得|怎么|哪天|去|在|给|给人)*(?:发|写|印|登|包|送|订|定|买|做|随|给|出|请|交|准备|念)?(?:个|一个|一副|点|的)*', TAIL = '(?:要|该|哪天|什么时候|几号|多少|多少钱|怎么|写|发|送|包|给|请|订|准备|几天|有|能|可以|的|日子|好|合适|吗|呢|了)*$';
const T = (w: string) => new RegExp(`${ACT}(?:${w})${TAIL}`);
const NOTICE = T('讣告|讣闻|讣文|报丧|报丧帖|白帖'), CASH = T('帛金|奠仪|奠金|赙仪|丧仪|吊礼|白包|白礼|白金包|白事(?:的)?(?:礼金|份子钱?|红包|礼钱)|丧事(?:的)?(?:礼金|份子钱?)'), WREATH = T('花圈|挽联|挽幛|挽花|白花|黑纱|悼词|悼文|祭文|祭幛|遗像|纸扎|纸人纸马'), LEAVE = T('丧假|奔丧假|白事假'), VISIT = T('吊唁|吊丧|吊孝|致哀');
const BURY = /^(?:我们?|咱|俺|家里|的|老|爸|妈|爹|娘|父亲|母亲|爷|奶|外公|外婆|姥姥|姥爷|公公|婆婆|伴|老公|老婆|老头子?|老太太|老爷子|人|长辈|亲人|去世了?|过世了?|走了|没了|死了|要|想|准备|该|哪天|什么时候|几号)*(?:埋人?|下土)(?:哪天|什么时候|几号|的?日子|好|合适|了|吗|呢)*$/;
const BOTH: { id: EventId }[] = [{ id: 'chubin' }, { id: 'anzang' }], RENQING: Go = { href: '#/renqing', label: '记人情账' };

export function sangAsk(said: string): { none: string; hits: { id: EventId }[]; link?: Go; maybe: true } | null {
  const q = toJian(said).replace(/[\s，。！？!?,.~～…、]+/g, '');
  if (q.length < 2 || q.length > 20) return null;
  const say = (none: string, link?: Go) => ({ none, hits: BOTH, ...(link && { link }), maybe: true as const }), name = q.replace(new RegExp(ACT), '').replace(new RegExp(TAIL), '');
  if (NOTICE.test(q)) return say('发讣告、报丧不用挑日子，出殡、安葬的日子定了就发。');
  if (CASH.test(q)) return say('白包在去吊唁、送别那天给，不用挑日子；给多少照当地、照交情。收的、送的都能记在人情账里。', RENQING);
  if (WREATH.test(q)) return say(`「${name || q}」不用挑日子，出殡、告别那天之前备好就行。`);
  if (LEAVE.test(q)) return say('丧假不用挑日子，接到消息就请；能请几天问单位。');
  if (VISIT.test(q)) return say('吊唁不用挑日子，照主家说的时间去。');
  if (BURY.test(q)) return say(/走了|没了|死了|去世|过世/.test(q) ? '请节哀。下葬那天看「安葬」，灵柩出门看「出殡（移柩）」。' : '下葬那天看「安葬」，灵柩出门看「出殡（移柩）」。');
  return null;
}
