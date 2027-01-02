/** 判语白话：原文与术语译成一般人看得懂的话。 */
// 长循环分批把控制权交回 Vitest，避免阻塞测试进度回传（onTaskUpdate）。
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { isInternal, plainCaution, plainLine, plainYxj, plainZonghe } from '../src/domain/plain';

describe('判语白话', () => {
  it('《玉匣记》判语', () => {
    expect(plainYxj('壬戌日不在《动土开基吉日》之列')).toBe('这天（壬戌日）不在《玉匣记》「动土开基吉日」的名单里');
    expect(plainYxj('九星值卜木：凡造作、嫁娶、移徙、开店、葬埋，遇此，三年之内，主大惊，口舌，财物耗散，百事衰败。')).toBe('当天值日的九星「卜木」是凶星，古书说办大事碰上它不吉（已算进等级，原话见「各书怎么说」）') // 第四轮 F-03：原话不直接摆出;
    expect(plainYxj('九星值人专，能解诸凶')).toBe('当天值日的九星「人专」是吉星，能化解不吉');
    expect(plainYxj('闭日，出行通用吉日所忌')).toBe('这天是「闭」日，《玉匣记》「出行通用吉日」说这种日子不宜');
    expect(plainYxj('认不出的照原样')).toBe('认不出的照原样');
  });
  it('留意事项去掉内部用语', () => {
    expect(plainCaution('归忌日：《协纪》《象吉通书》《永吉通书》《剋择讲义》均忌入宅、移徙；本口径从《玉匣记》，只作提醒')).toBe('这天是归忌日（《协纪辨方书》等四部书忌搬家入宅），已降一等' /* fix16 B3-11 */); // 1.27.0（D-0023 第 3 点）搬家逢归忌降一等
    expect(plainCaution('黑道日')).toBe(''); // 2027-01-01：口诀的黑道不影响好坏，不说（婚嫁那句带化解的照说）
    // 一句里不连说两遍「这天是」、同一天两张名单合成一句
    expect(plainLine('火星日：修造所忌；地贼日：修造竖柱所忌')).toMatch(/；又是地贼日/);
    expect(plainLine('庚子日在《穿井吉日》之列；庚子日在《修井吉日》之列')).toBe('这天（庚子日）在《玉匣记》「穿井吉日」「修井吉日」的名单里')
  });
  it('诸书综合依据', () => {
    const p = plainZonghe({ tier: '平', key: [], yes: ['协纪辨方书', '诹吉便览', '鳌头通书', '臞仙（地和）'], no: ['玉匣记'], dengdi: null, why: ['说宜：…', '协纪宜忌等第：不在表内（无等第表所列凶神）', '大吉神：月德', '协纪吉神 3、凶神 4', '可用，心月狐（凶）'] });
    expect(p.summary).toBe('4 部古书说可以，只有《玉匣记》说不宜');
    expect(p.lines).toEqual([
      '这天逢月德，古书说能化解不吉',
      '这天算是可用的日子',
      '值日的心宿，老说法不吉',
    ]);
  });
});

describe('判语白话：全量检查', () => {
  it('一年各月、全部事项（婚嫁五对生肖）的判语与留意，译后都不留原文格式与内部用语', async () => {
    const { eventMonth } = await import('../server/almanac');
    const { EVENT_LIST } = await import('../src/domain/almanacShared');
    const { isInternal, plainLine } = await import('../src/domain/plain');
    const couples = [{ bride: '子', groom: '午' }, { bride: '卯', groom: '酉' }, { bride: '辰', groom: '戌', brideGz: '丙辰', groomGz: '甲戌' }, { bride: '巳', groom: '亥', brideGz: '己巳', groomGz: '丁亥' }, { bride: '未', groom: '丑' }];
    const bad = new Set<string>();
    for (let m = 1; m <= 12; m++) {
      await yieldToRunner();
      for (const e of EVENT_LIST)
        for (const c of e.id === 'jiaqu' ? couples : [undefined])
          for (const d of eventMonth(`2027-${String(m).padStart(2, '0')}`, e.id, c as never).days)
            for (const s of [...d.reasons, ...d.cautions, ...d.ji]) {
              if (isInternal(s)) continue;
              const out = plainLine(s);
              if (/所忌|所宜|之列|本口径|专项按|只作提醒|所用$|《[^》]*$|）（|[；，]$/.test(out)) bad.add(`${out}  <=  ${s}`);
            }
    }
    expect([...bad]).toEqual([]);
  }, 600_000);
  it('篇名归书：鳌头通书的篇不算在玉匣记名下；多篇名同书只写一次', () => {
    expect(plainLine('壬午日在《祭墓吉日（《鳌头通书》）》之列')).toBe('这天（壬午日）在《鳌头通书》「祭墓吉日」的名单里');
    expect(plainLine('丁丑日不在《造仓库吉日》冬季与《修仓库吉日》之列')).toBe('这天（丁丑日）不在《玉匣记》「造仓库吉日」冬季与「修仓库吉日」的名单里');
    expect(plainLine('伏断日（亥日壁宿）：雕刻所忌')).toBe('这天是伏断日（亥日壁宿；古书说诸事难成），古书说不宜雕刻');
    expect(plainLine('彭祖百忌：甲不开仓，财物耗散（《永吉通书》入仓亦引；只作提醒）')).toBe('彭祖百忌说甲日不宜开仓，怕财物耗散（《永吉通书》入仓亦引）');
    expect(isInternal('勾绞、土禁、八座冰消尚未计入，请师傅复核')).toBe(true);
  });
});
