/** 第四轮 K 区（繁体与港台用词）、R 区小修：按地区的繁体说法、已婚不叫新娘、繁体时辰也能排四柱。 */
import { describe, expect, it } from 'vitest';
import { toFanFor } from '../src/domain/fanti';
import { plainXz, xzOwners } from '../src/domain/plain';
import { proXz, siZhu } from '../src/domain/pro';

describe('K 区：繁体用词按地区', () => {
  const tw = toFanFor('tw');
  const hk = toFanFor('hk');
  const any = toFanFor('');
  it('各地通用的说法', () => {
    expect(any('家里长辈的情况（选填）')).toBe('家裡長輩的情況（選填）'); // K-02：「里长」不再吃掉「家里」
    expect(any('卧房')).toBe('臥房');
    expect(any('收账纳财')).toBe('收帳納財');
    expect(any('导出的文件存在这台设备上，在新设备上导入即可')).toBe('匯出的檔案存在這台裝置上，在新裝置上匯入即可');
    expect(any('链接')).toBe('連結');
    expect(any('不用绑卡')).toBe('不用綁定信用卡');
    expect(any('通过 Apple 登录')).toBe('使用 Apple 登入');
    expect(any('重新获取（59 秒）')).toBe('重新取得（59 秒）');
    expect(any('属牛的亲友当天回避')).toBe('屬牛的親友當天迴避');
    expect(any('《太岁地母经》；原书繁体，这里转为简体')).toBe('《太歲地母經》；原書繁體');
    expect(any('安装机器设备')).toBe('安裝機器設備');
  });
  it('K-06：冬月、腊月写十一月、十二月（日历格单独两个字也换）', () => {
    expect(any('冬月')).toBe('十一月');
    expect(any('农历冬月十四')).toBe('農曆十一月十四');
    expect(any('腊月十六')).toBe('十二月十六');
  });
  it('K-03、K-15、K-01：港澳写「裏」「帳戶」「睡房」', () => {
    expect(hk('家里人分享给你的日子')).toBe('家裏人分享給你的日子');
    expect(hk('这里')).toBe('這裏');
    expect(hk('问卦账号')).toBe('問卦帳戶');
    expect(hk('卧房的床')).toBe('睡房的床');
    expect(tw('这里')).toBe('這裡');
  });
  it('K-10、K-11、K-16：台湾的说法，香港不变', () => {
    expect(tw('纳采（过大礼）')).toBe('訂婚（文定・納采）');
    expect(tw('嫁娶（迎亲）')).toBe('嫁娶（迎娶）');
    expect(tw('如「阿仔」「新抱」「爸爸」')).toBe('如「兒子」「媳婦」「爸爸」');
    expect(tw('北京时间10时')).toBe('北京時間（台灣同一時間）10時');
    expect(hk('纳采（过大礼）')).toBe('納采（過大禮）');
    expect(hk('北京时间10时')).toBe('香港／北京時間10時'); // 第四轮 O-06：港澳写「香港／北京時間」
  });
});

describe('K-17：繁体界面带入的时辰（午時）照样排出时柱', () => {
  it('时、時都认', () => expect(siZhu('2027-05-24', '午時（11–13點）')).toBe(siZhu('2027-05-24', '午时（11–13点）')));
});

describe('K-18：已婚的不叫新娘', () => {
  const raw = '女命甲子年生，丑时：六十女「孤辰寡宿」年月日已有两字，时辰勿取丑时（《剋择讲义》）';
  it('「我家」给了称呼就用它', () => {
    expect(plainXz(raw, false, false, xzOwners({ gz: '甲子', nv: '乙丑', who: ['丈夫', '妻子'] }))).toBe('丑时：古书按妻子的出生年说，这个时辰不宜（《剋择讲义》六十女），避开即可');
    expect(plainXz(raw, false, false, xzOwners({ gz: '甲子', nv: '乙丑', who: ['新郎', '新娘'] }))).toMatch(/^丑时：古书按新娘的出生年说，这个/);
  });
  it('出日课：婚嫁写新娘，入宅写女主人', () => {
    expect(proXz(raw, { type: 'marriage' })).toMatch(/^丑时：古书按新娘的出生年说，这个/);
    expect(proXz(raw, { type: 'ruzhai' })).toMatch(/^丑时：古书按女主人的出生年说，这个/);
  });
});
