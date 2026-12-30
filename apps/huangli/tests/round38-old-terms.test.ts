// 老黄历上印的用事名，选日子里搜得到（第 6 组走查：搜「嫁娶」说「还没有单独的一条」）
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { ALIASES } from '../server/duizhao';
import { OLD_NAME } from '../src/domain/plain';
import { EVENT_LIST } from '../src/domain/almanacShared';

const now = new Date('2026-12-24T10:00:00+08:00');
const ids = (q: string) => searchEvents(q, now).hits.map((h) => h.id);
// 纸本黄历、《协纪》用事表上常见的词
const PAPER = '祭祀 祈福 求嗣 上册受封 上表章 袭爵受封 会亲友 冠带 冠笄 出行 上官赴任 临政亲民 结婚姻 纳采问名 纳采 问名 订盟 嫁娶 进人口 移徙 入宅 远回 安床 解除 沐浴 剃头 整手足甲 求医疗病 疗目 针刺 裁衣 合帐 筑堤防 修造动土 起基 定磉 竖柱上梁 盖屋 修仓库 鼓铸 经络 酝酿 开市 立券交易 立券 交易 纳财 开仓库 出货财 修置产室 开渠穿井 开渠 掘井 安碓硙 补垣塞穴 补垣 塞穴 扫舍宇 修饰垣墙 平治道涂 破屋坏垣 伐木 捕捉 畋猎 取鱼 结网 乘船渡水 栽种 牧养 纳畜 破土 安葬 启攒 入殓 移柩 成服 除服 立碑 修坟 谢土 安门 作灶 塑绘 开光 斋醮 安香 安机械 造车器 置产 分居 习艺 入学 探病 开生坟 合寿木 造畜稠 造仓 开厕 放水 开池 作陂 架马 行丧 出火 拆卸 挂匾 赴任 词讼 出师 教牛马'.split(' ');

describe('老黄历上的用事名', () => {
  it('纸本黄历上的词一个不落：要么指到这里的一件事，要么用白话说清是什么、指到典籍', () => {
    const lost = PAPER.filter((w) => { const r = searchEvents(w, now); return /没认出|还没有单独的一条/.test(r.none ?? '') || (!r.hits.length && !r.link && !/不用挑日子/.test(r.none ?? '')); });
    expect(lost).toEqual([]);
  });
  it('今日页宜忌旁小字写的老叫法（「婚嫁（嫁娶）」），搜它就到那一件', () => {
    for (const [label, olds] of Object.entries(OLD_NAME)) for (const w of olds.split('、')) expect(ids(w), `${w}→${label}`).toContain(EVENT_LIST.find((e) => e.label === label)!.id);
  });
  it('指到哪一件，和各书名目对照表（服务器那份）一致', () => {
    expect(ids('嫁娶')).toEqual(['jiaqu']);
    expect(ids('订盟')).toEqual(['dinghun']); // 原来说最近的是「签约交易」
    expect(ids('修饰垣墙')).toEqual(['nibi']); // 原来说最近的是「室内装修」
    for (const [w, id] of [['会亲友', 'yanke'], ['进人口', 'yangzi'], ['上官赴任', 'shangren'], ['经络', 'anji'], ['酝酿', 'zaojiu'], ['作灶', 'anzao'], ['塞穴', 'chuchong'], ['平治道涂', 'xiuqiao'], ['冠带', 'guanji'], ['求嗣', 'qiusi']] as const) {
      expect(ids(w), w).toContain(id);
      expect(ALIASES[id]!.some((a) => w.includes(a)), `${w} 在对照表里`).toBe(true);
    }
  });
  it('先用白话说是什么；只是最接近的照实说；没有单独一件的不硬配', () => {
    expect(searchEvents('嫁娶', now).hits[0].note).toBe('老黄历上的「嫁娶」：男娶女嫁，办婚礼、迎亲。在这里看「婚嫁」。');
    expect(searchEvents('疗目', now).hits[0].note).toMatch(/治眼病。这里没有单独的一条，最接近的是「看病」/);
    const jc = searchEvents('解除', now);
    expect(jc.hits).toEqual([]);
    expect(jc.none).toMatch(/^老黄历上的「解除」：打扫屋子.*这里没有单独挑这件事的一条/);
    expect(jc.link).toEqual({ href: `#/dianji/search?q=${encodeURIComponent('解除')}`, label: '到典籍里查「解除」' });
    expect(searchEvents('探病', now).hits).toEqual([]); // 探望病人，不指到「看病」
    expect(searchEvents('教牛马', now).hits).toEqual([]); // 对应的两件没开放，不给点不开的入口
    expect(searchEvents('远回', now).hits[0].note).toMatch(/出远门回家.*归忌/);
  });
  it('整词才认：前后带「宜」「吉日」「是什么意思」的也认，别的话里碰巧有这两个字的不认', () => {
    for (const q of ['宜嫁娶', '嫁娶吉日', '嫁娶是什么意思', '忌嫁娶']) expect(ids(q), q).toEqual(['jiaqu']);
    expect(searchEvents('夫妻分居', now).hits.map((h) => h.note ?? '').join('')).not.toMatch(/老黄历上的/);
    expect(searchEvents('解除合同', now).none ?? '').not.toMatch(/老黄历上的/);
  });
  it('原来搜得到的不变', () => {
    expect(ids('祭祀')[0]).toBe('jisi');
    expect(ids('纳采')[0]).toBe('dinghun');
    expect(ids('移徙')[0]).toBe('banjia');
    expect(ids('结婚')[0]).toBe('jiaqu');
  });
});
