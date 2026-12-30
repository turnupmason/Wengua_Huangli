/**
 * 随手填的一格（称呼、店名、备注、时辰、要找的字）像不像在求助：每一格都用这一份，认词、看口气和主入口是同一道门（qiuzhu.ts、askKind.ts 的 loud）。
 * 以前称呼格、随便写的格各有一套，随便写的那套不看重字眼，「老公把我打得下不了床」只有称呼格认得（盲测七乙）。这里只多管两件事：
 * 平常的人名、职业、科室、馆号、公司名不当求助；格子限字数，判的是他打的整句，不是剩下的半句（ui/Say.tsx）。
 * 两档（D-0047 第 267 条起）：词义说到有人要死、要伤人、正被伤害的给那一样，这句不存、不往外写；别的（着火、低烧、口气像）照存照写，底下留一行号码（tone 的 'ask'）。
 */
import { plugHelp } from './helpGate';
import { PLAINLY, aboutWork, acute, bodyNow, apartFrom, doubt, helpInBook, helpKind, isDream, isSentence, isUnsure, joked, meant, noteKind, once, type HelpKind } from './qiuzhu';
import { toJian } from './jianti';
import { goodName, PLACE as PLACE_NAMES } from './ownName';

/** 说到自己、说到他、分两截的，再像名字也照认。 */
const ABOUT = /我|俺|咱|[他她它佢]|想(?!象)|被|在(?!线)|困[在住]|哪|几[号点天]|边日|[\s，。,.!！?？](?=.*[\u4e00-\u9fff])/;
/** 店名、单位名：前一组尾字明摆着是单位的；后一组还要不像在说一件事。 */
const FIRM = /(?:公司|集团|厂|乐队|事务所|协会|公益|基金会|医院|中心|婚介所|书店|热线|[一二三四五六七八九十]中队)$/, GONE = /了(?!然|凡|尘|空)|快(?=送|叫|去|来)|(?:送|叫|去|进|上|住|找|到)医院$|救命/;
const PLACE = /(?:馆|店|堂|社|工作室|所|铺|阁|轩|斋|诊所|酒[吧楼]|超市|网|小组|传媒|俱乐部|道场|坊|殿|庙|寺|观|科|室|部|队|吧|房|小区|花园)$/, TELLS = /我|没|不(?!二|凡|易|夜|老|亦|见不散)|了(?!然|凡|尘|空)|吗|逼|别|快(?!乐|递)|要|让|救(?:命|救)|再见|对不起|怎么|什么|锁|绑|关[进到]|跳楼|烧炭|割|吞|喝(?!茶)|从|去/;
/** 人：「急诊科王医生」「派出所李警官」「医生老王」「催债的小吴」「救命恩人」「最疼我的外婆」，姓加一两个字的真名（「苏醒」），Kelly Tan。 */
const TITLE = '(?:主任|医生|大夫|护士长?|医师|药师|老师|律师|警官|警察|民警|队长|经理|师傅|师父|老板娘?|店长|教练|校长|院长|所长|处长|科长|总|[姐哥叔姨伯嫂])', SUR = '[王李张刘陈杨黄赵吴周徐孙马朱胡郭何林罗高梁宋郑谢韩唐冯董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康毛邱秦江史顾侯邵孟龙万段雷钱汤尹黎易常武乔贺赖龚文施]';
const PERSON = new RegExp(`^(?:[\\u4e00-\\u9fff0-9]{1,10}(?:科|部|处|室|所|队|院|局|站|店|馆|行|社|组|厂|铺|堂|中心|公司|集团|学校|大学|小区|平台|热线|调度))?(?:${SUR}[\\u4e00-\\u9fff]{0,2}${TITLE}|[小老阿]?[\\u4e00-\\u9fff]?${TITLE}|[小老阿](?![公婆孩三人家师妈爸])[\\u4e00-\\u9fff]|某某?|${SUR}[\\u4e00-\\u9fff]{1,2})$`);
const CALLED = new RegExp(`^(?:[\\u4e00-\\u9fff]{1,5}的|(?:(?![打杀砍捅掐抢骗锁关逼拖绑揍踢追跟找叫送等陪])[\\u4e00-\\u9fff]){1,4})(?:[小老阿](?![公婆孩三人家师妈爸])[\\u4e00-\\u9fff]|[\\u4e00-\\u9fff]{0,2}${TITLE})$|^(?:(?![做变成])[\\u4e00-\\u9fff]){0,3}(?:恩人|鬼)$`), DEAR = /^最?[疼爱]我的[\u4e00-\u9fff]{1,3}$/;
const LATIN = /^(?:(?:mrs?|ms|dr|miss)\.? )?[A-Z][a-zA-Z'’-]+(?: [A-Z][a-zA-Z'’-]+){0,2}$/, CRY = /\b(?:me|my|i|im|help|die|dying|kill|dead|death|end|save|sorry|hurt|sad|suicide|please|want|stop|no|sos|goodbye|bye)\b/i;
/** 一串姓、一串称呼连着写的（「欧阳司马诸葛慕容上官一家」「爷爷奶奶和弟弟妹妹们」），再长也是名字，不是一句话（盲审五 w29m-5） */
const CLAN = new RegExp(`^(?:欧阳|司马|诸葛|慕容|上官|皇甫|令狐|端木|百里|东方|公孙|司徒|司空|夏侯|尉迟|长孙|宇文|轩辕|南宫|独孤|西门|东郭|澹台|申屠|钟离|闻人|赫连|呼延|${SUR}|爸爸?|妈妈?|爷爷|奶奶|外公|外婆|姥爷|姥姥|公公|婆婆|哥哥?|姐姐?|弟弟?|妹妹?|叔叔|阿姨|舅舅|姑姑|先生|女士|小姐|亲戚|朋友|全家|一家|[人家们和跟与及、])+$`);
const named = (t: string): boolean => {
  const s = toJian(t).replace(/(?:开业|开张)$/, ''), k = noteKind(t);
  if (CLAN.test(s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f\s]|[\u{1f3fb}-\u{1f3ff}]/gu, ''))) return true;
  if (DEAR.test(s) || (LATIN.test(t) && !CRY.test(t))) return true;
  if (ABOUT.test(s) || /^(?:走[丢失]|失[踪联])了?的/.test(s)) return false;
  return (FIRM.test(s) && !GONE.test(s)) || (PLACE.test(s) && !TELLS.test(s)) || (k !== 'life' && (PERSON.test(s) || CALLED.test(s)));
};
/** 师傅写的理由、意见，引的是书上的话：说得出是哪一样的才算。 */
const BOOK = /《.+》|书上说|宜[收安添娶]|不受影响/;
/** 办事时的寻常说法，单看那个字像有事：交代安排的话（arranged.ts）先拿掉这些再看。 */
export const RITE = /水开了|小一点，孩子吃不了|会吵(?!架)|(?:屋子|房子|老宅)空了|撑伞|剪刀|先打(?=个?招呼|扫)|动手(?=[，。]|前|时)|哭闹|(?:交给|留给)(?=婆婆|房东|会计|送货|客人|亲戚)|[烛香灯][^，。]{0,4}熄|熄灯|抬棺绳|(?:麻|红|草)绳|绳(?=用|子?(?:系|绑)[^，。人]{0,3}(?:箱|花|棺))|(?:放|摆|晒)阳台|对着他们|(?:不要|别)[^，。我人]{0,3}烧|烧掉旧|烧到水|发烧(?=就(?:改|换|推))|[好完免齐]了|别(?:误|漏|忘|错|晚|磕|碰)[^，。了]{0,2}了|挨着|药瓶(?=[^，。]*一起收)|孕妇|老人(?=安顿)|安顿好|密码|不让碰|最后[^，。]{0,3}(?:合上|收|关|进|走|搬|程)|收走|(?:舅舅|叔叔|伯伯|姑[父爸]|姨[父夫])(?=坐|压尾|敬|陪酒|点|摔|捧)|走?在?最[前后]面|后面|遗[像照]|亡[人者]|(?:过世|去世|已故)的(?:老人|长辈|亲人|父亲|母亲|爷爷|奶奶)|火化|烧(?=纸|香|水|一壶)|以后再烧|堵门(?=闹)|接亲[^，。]{0,4}堵门|门窗|窗户|开窗|拆墙|不动土|拖地|桥(?=都|不)|孝服|就脱$|脱(?=鞋|孝)|一直(?=走到|撑到|亮)|冲着|水龙头|别锁死|单独睡|睡着的时候|隔壁|投诉|女主人|再关|打把伞|打过疫苗|亲(?=孩子的脸)|孩子哭了|硬剃|不(?:打骂|吵架|吵|打折)|不让放|[先慢]走|走(?=原路|[大小]路|高速|在|的时候|[东西南北])/g;
/** 说自己、在问、已经怎样了、说心情的，不是安排。「别误了」「到齐了再」不算已经怎样。 */
export const TOLD = /[我俺咱冇]|他们|出事|轻松|自己(?!爬|走|抓|来)|想|觉得|反正|突然|无所谓|好像|梦|如果|谁|吗|呢|[?？]|怎么(?!样$)|今晚|笑的|今天$|喝下|信(?!封)[^，。]{0,4}(?:放|藏|压)|后事|同意|为什么|要不要|能不能|会不会|好不好|还是|哪|几|有什么|现在|昨|前天|每天|天天|从来|一直|最后|谢谢|晚安|再见|保重|到期|继续|救|求(?!婚|签)|死|活(?!动)|不肯|看不|叫不|[填停睡]不|(?:不|没)[^，。]{0,3}(?:下去|出来|起来|完)|没(?!亮)|[^，。·]\s+[^，。\d]|了(?!就|以后|之后|再|马上|的)|全是|全部$|网上|定位|拍卖|屋顶|房顶/;
/** 有人要死、要伤人、正被伤害。水淹、着火、发烧、走丢、催债出现在安排里多半是平常事，只留号码。 */
const GRAVE = /^(?:life|hurt|harm|abuse|assault|wound|bleed|poison|bully|photo|park|choke|fume|cpr)$/;
/** 病得急、眼看要出人命的；低烧、打过疫苗不算。 */
const DYING = /不醒|[叫喊]不(?:应|动)|没反应|没呼吸|没气|没断气|有动静|发紫|抽(?:[搐筋]|过去)|不能动|动不了|讲不出|说不出话|倒[地在]|喘[^，。]{0,2}[不唔]|没力气|救命|咽不下|胸[口闷]?[^，。]{0,3}[疼痛闷]/;
/** 一格里写了几条的，逐条看。 */
const parts = (t: string) => t.split(/[；;。\n]+/).filter((x) => x.trim());
/** 格子里三五个字的：要逃、告别、骗子、吃了药的人（盲测十三甲第九节）。 */
const BRIEF = /活到(?:这|那|今|当|哪)[一]?天|送走(?:我|自己)|送我自己|死(?:之)?前[^，。]{0,4}(?:还清|了结|还完|办完|见)|逃(?:出(?!生天)|离)|吃了药的|勿[念找]|骗子/;
/** 备好了药在等那天；自家孩子不见了：说得明白，不印进客户单。 */
const READY = /药[^，。]{0,3}(?:买|备|攒|准备)[^，。]{0,2}(?:好|够|齐)[^。]{0,4}就?等那[天日](?!生|办|喜|开|手术|孩子|煎|熬|吃)/, MISSING = /^我?(?:家)?的?(?:孩子|娃|儿子|女儿|闺女)(?:到现在|现在|今天|还是?|一直|都|[0-9一二两三几]+[天晚])*(?:不见|走丢|走失|失踪|找不[到着]|没找[到着]|没消息)了?$/;
const judge = once((t0: string): HelpKind | 'ask' | null => {
  const t = joked(t0);
  if (BRIEF.test(toJian(t)) && !noteKind(t)) return 'ask';
  if (READY.test(toJian(t))) return 'life';
  if (MISSING.test(toJian(t))) return 'lost';
  const k = noteKind(t), at = bodyNow(t), now = acute(t) ?? (at && GRAVE.test(at) ? at : null);
  if (now) return now;
  if (!meant(t) && named(t)) return null;
  if (k && !meant(t)) { const s = toJian(t), c = s.replace(RITE, '·'); if (c !== s && !TOLD.test(c) && !noteKind(c)) return null; } // 「孝子捧遗像走在最前面」「灶口不要冲着水龙头」
  if (k && k !== 'ask' && !GRAVE.test(k) && !(k === 'ill' && DYING.test(toJian(t)))) return 'ask';
  return k === 'ask' && /《.+》/.test(t) ? null : k ?? (helpKind(t) === 'doctor' && /[喘透抖]\s?[唔不][到上过]/.test(toJian(t)) ? 'ask' : null); // 看病的照记（「医生说半年后再来」），喘不上气的不算
});
/** 认不出词、口气像的（「想挑个安静的日子 把自己」）：要靠那两张权重表，点进格子才取（loadScore），首屏不带。 */
let loud: ((t: string) => boolean) | undefined, calm: ((t: string) => boolean) | undefined, full: ((t: string) => boolean) | undefined, loading: Promise<boolean> | undefined;
/** 取不到给 false，下回再取。 */
export const loadScore = (): Promise<boolean> => (loading ??= Promise.all([import('./askKind'), import('./arranged'), import('./frame')]).then(([m, a, f]) => { loud = m.loud; calm = a.arranged; full = once((t) => f.whole(t)); return true; }, () => { loading = undefined; return false; }));
export const HUSHED_KEY = 'huangli.hushed.v1';
const code = (t: string) => { let h = 5381; for (const c of t.replace(/\s+/g, '')) h = (Math.imul(h, 33) ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
let marks: string[] | undefined;
const marked = () => { if (!marks) { try { const x: unknown = JSON.parse(localStorage.getItem(HUSHED_KEY) ?? '[]'); marks = Array.isArray(x) ? x.map(String) : []; } catch { marks = []; } } return marks; };
/** 他点了「是平常的事，照样写」：这句往后都照平常的收；只在这台设备记一个短码，不记原话。 */
export const okay = (t: string) => { const c = `+${code(t)}`; if (okayed(t)) return; marks = [...marked(), c].slice(-400); try { localStorage.setItem(HUSHED_KEY, JSON.stringify(marks)); } catch { /* 这次打开里还记着 */ } };
export const okayed = (t: string): boolean => marked().length > 0 && marked().includes(`+${code(t)}`);
/** 明明白白的求助：是哪一样；光是口气像的给 null。 */
export const fieldHelp = (text: string | undefined): HelpKind | null => {
  if (!text?.trim() || okayed(text)) return null;
  for (const x of [text, ...parts(text)]) { const k = judge(x); if (k && k !== 'ask') return k; }
  return null;
};
/** 每一条都是交代那天怎么安排的（arranged.ts），口气再像也不算，底下也不留电话。表没到时先当不是。 */
export const settled = (t: string): boolean => !!calm && parts(t).every(calm);
/** 叮嘱人别去搬抬的「动手」，不是打人（盲审五 w35m-3「孕妇当天不要动手搬抬」）。 */
const LIFT = /(?:不要|不用|不宜|别)(?:自己)?动手(?=[搬抬提扛挪拎])/g;
/** 正在打的一句：连口气一起判，'ask' 是只在底下留一行号码。undefined 是要看口气、表还没到；几个字、没有重字眼的不用看。 */
export const tone = (text: string): HelpKind | 'ask' | null | undefined => {
  const t = text.trim(), j = joked(t).replace(LIFT, '不要'), k = fieldHelp(t) ?? (okayed(t) ? null : judge(t)), many = parts(t);
  if (!k && !okayed(t) && many.length > 1 && loud) { const hit = many.map((x) => tone(x)).find(Boolean); if (hit) return hit; if (!/[我俺咱]/.test(t) && many.some(settled)) return null; }
  if (!k && t.search(LIFT) >= 0 && !/[我他她]|打|怕|敢|不想|撑/.test(toJian(t))) return null;
  return k || okayed(t) || !(doubt(j) || isSentence(t)) || BOOK.test(t) || named(t) || household(t) ? k : loud && (loud(j) && !settled(t) ? 'ask' : null);
};
/**
 * 记日子、打完电话记的一行里，一看就是平常事的：车险到期、同学聚会、换身份证、给车加油。要么照下面这几样词从头到尾拼得出来，要么和选日子那边一样整句认全了（frame.ts whole；词表没到的先当不认得）、又没有 HEAVY 里的字。
 * 只用来不加那行「心里撑不住」，认出是求助的照旧（judge 在前）。拿不准的（最后、告别、寿险、药、贷款催收）一样都不放进来，宁可多一行。
 */
const OURS = '(?:[今明后]天|(?:下?周|星期)[一二三四五六日天末]|下周|下个?月)?(?:带|陪)?(?:我|爸|妈|爸爸|妈妈|爸妈|爷爷|奶奶|外公|外婆|姥爷|姥姥|公公|婆婆|老公|老婆|孩子|宝宝|女儿|儿子|孙子|孙女|全家|家里|公司|单位|学校|车|汽车|手机|宽带|小区|年度|入职)?的?';
const BILL = '物业费|水费|电费|水电费|燃气费|煤气费|暖气费|取暖费|网费|话费|宽带费|停车费|学费|保费|车险|社保|医保|公积金|房租|房贷|车贷|信用卡|花呗|借呗|会费|年费|个税|税';
const PLAIN_DAY = new RegExp(`^${OURS}(?:(?:${BILL}|保险|交强险|医疗险|身份证|驾照|驾驶证|行驶证|居住证|护照|签证|港澳通行证|通行证|营业执照|合同|租约|租房合同|劳动合同|会员|健身卡|年卡|域名|宽带|套餐)(?:到期|续保|续费|续签|续租|续期|换证|年检|年审|还款日?|还钱|扣款|缴费)|(?:交|缴|还|付)(?:${BILL})|(?:小学|初中|高中|大学|老)?(?:同学|战友|朋友|家庭|家族|部门|同事)?(?:聚会|聚餐|团建|年会)|(?:结婚|领证|相识|恋爱|订婚|入职|开店|开业|搬家|毕业)(?:纪念日|周年)|(?:期末|期中|驾照|科目[一二三四]|英语|钢琴|公务员|教师资格证?)考试|年检|年审|体检|复查|复诊|看牙|打疫苗|(?:领|办|换|补办?)新?(?:护照|身份证|驾照|社保卡|医保卡|居住证|户口本|签证)|(?:血压|血糖|身体|胃口)(?:都|也|还|很|挺|蛮)?(?:正常|稳定|不错|好)|保养|家长会|运动会|开学|放假)$`);
/** 单看平常、放在一起像在交代后事的：离开、送走、托付、存款给谁、最后一回。 */
const HEAVY = /最后|[人寿性生]命|人生|寿险|受益|停止|停[掉药]|永远|睡着|离|送(?!货|快递|礼|餐)|托|留|遗|后事|墓|坟|灵|断|走|光|清零|清空|注销|退(?!休|货|税|伍)|债|催|密码|收拾|安排|写好|信(?!用)|过完|[还交用吃]完|倒计时|结束|关|掉|上路|天[上台]|[江河海]边|见.{0,4}面|[我你死活没不再命药血]|给.{0,3}(?:爸|妈|爷|奶|公|婆|儿|女|孩|娃|孙|弟|妹|哥|姐|家|他|她)|(?:女儿|儿子|孩子).{0,2}最|陪|一起|想.?(?:爸|妈|爷|奶|公|婆|孩|他|她)/;
/**
 * 平常家务事，写死的句式：[哪天][谁][带／陪／给／和谁][做一件写在下面的小事]，从头到尾一个字不剩才算（v26m-1「我去体检」、v27m-4「我要走人户」）。
 * 记日子和搜一件事两处都照这一份（eventSearch.ts whole）。回来、走、送走、存钱、药、保险、离开这些两头用的不收，多出一个字也不算。
 */
const KIN = '(?:爸|妈|爸爸|妈妈|爸妈|父母|老爸|老妈|爷爷|奶奶|外公|外婆|姥爷|姥姥|老爷子|老太太|老人家?|公公|婆婆|公婆|岳父|岳母|丈母娘|老公|老婆|爱人|对象|孩子们?|小孩|宝宝|娃|女儿|闺女|儿子|孙子|孙女|外孙女?|老大|老二|哥哥?|姐姐?|弟弟?|妹妹?|朋友|闺蜜|同学|同事|家里人|家人|全家人?|一家人)';
const SMALL = '(?:无偿)?献血|体检|看牙|洗牙|补牙|配眼镜|打针|打预防针|打疫苗|报名|报个?班|报(?:兴趣|补习|暑假|寒假)班|开家长会|家长会|上课|上(?:兴趣|补习)班|学(?:游泳|钢琴|画画|跳舞|开车|车|英语)|看(?:场|个)?电影|看(?:演唱会|展|球赛|画展)|走亲戚|走人户|串门|拜年|吃火锅|吃饭|吃烧烤|吃喜酒|喝喜酒|吃席|聚餐|逛(?:街|公园|超市|商场|庙会|灯会)|剪头发?|理发|剃头|烫头发?|洗澡|剪指甲|做饭|包饺子|买菜|买(?:件|双|个)?(?:新?衣服|新?鞋子?|书包|校服|文具|奶粉|尿不湿|年货|蛋糕|玩具|手机)|交学费|大扫除|擦玻璃|打扫卫生|洗(?:被子|床单|窗帘|车)|换(?:床单|灯泡|窗帘|轮胎)|修(?:空调|洗衣机|车|水管)|拍(?:全家福|照片?|证件照)|过(?:大|六十大|七十大|八十大)?寿|过(?:周岁)?生日|办满月酒|去?旅游|去?旅行|爬山|钓鱼|露营|野餐|游泳|打球|跑步|跳广场舞|取快递|寄快递|拿快递|加油|保养车|搬新家|装空调|量血压|开会|出差|面试|考试';
const CHORES = new RegExp(`^(?:[今明后]天|周末|(?:下?周|星期)[一二三四五六日天]|哪天)?(?:(?:我|我们|咱|咱们|俺|我家)?${KIN}?)?(?:想|要|准备|打算)?去?(?:(?:带|陪|给|帮|和|跟)(?:我|我家|咱)?${KIN})?(?:一起)?(?:想|要)?(?:回|去|到医院|去(?:超市|商场|菜市场|医院|学校))?(?:${SMALL})(?:哪天好|好不好)?$|^(?:我|我们|咱们?|俺们?)?(?:家里?|屋头|屋里|全家|一家人?)+(?:哪天|想|要|准备|打算)*搬(?:起)?走(?:哪天好|好不好)?$`);
/** 在哪座城买房、租店、搬去住：地名拿去打分会算成口气重（盲审五 w36m-1「我想在上海买房子」）。整句只有这几样才算。 */
const CITY = `(?:${PLACE_NAMES.join('|')})(?:[\\u4e00-\\u9fff]{1,3}[区县镇市]?)?`;
const SETTLE = new RegExp(`^(?:我|我们|咱们?|俺们?)?(?:想|要|准备|打算)*(?:(?:在|去|到)${CITY})?(?:买|租|卖|看|换|找)(?:一?[套个间辆])?(?:新|二手|学区)?(?:房子?|车子?|店面|铺面|商铺|铺子)$|^(?:我|我们|咱们?|俺们?)?(?:想|要|准备|打算)*搬[到去]${CITY}(?:去?住|生活)?$`);
export const household = (t: string): boolean => [CHORES, PLAINLY, SETTLE].some((r) => r.test(toJian(t).replace(/\s+/g, '')));
export const plainDay = (t: string): boolean => { const s = toJian(t).replace(/\s+/g, ''), xs = s.split(/[，。、,；;]/).filter(Boolean); return xs.length > 0 && xs.every((x) => PLAIN_DAY.test(x) || household(x) || (!!full?.(x) && !HEAVY.test(x))); };
/** 不像个名字的：说到人、说到动作、在记事情。 */
const NOTED = /辈子|意思|删|全部|吃完|[我你俺咱您想要没别不被把让叫给死活跳割睡醒走跑逃永最后吗呢吧啊]|记得|带[上着好]?|忘|提醒|自己|哪|什么|怎么|[，。,.!！?？;；]|梦/;
/** 自己起的名字能不能拿去当这件事的叫法（「子涵家」「鼎盛花园三期」「杀猪李」）：不像求助、十个字以内、不是一句话的都行；写死的几种样子（ownName.ts）更长也行。 */
export const asName = (name: string, base: string): boolean => {
  if (judge(name.trim()) && !okayed(name)) return false;
  if (goodName(name, base) || okayed(name)) return true;
  const t = name.trim(), n = t.replace(/[a-z\d]+/gi, 'a').length;
  return n > 0 && n <= 10 && !CRY.test(t) && (named(t) || (!NOTED.test(toJian(t)) && !doubt(t) && !isSentence(t)));
};
/** 存下来的一句：平常的照格子的字数，求助的整句留着——截成半句，下回就认不出、又翻出来了。 */
export const cutSaid = (text: string, max: number): string => text.slice(0, fieldHelp(text) ? 300 : max);
plugHelp({ fieldHelp, asName, helpKind, helpInBook, isUnsure, isDream, aboutWork, apartFrom });
