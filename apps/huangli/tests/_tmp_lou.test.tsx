process.env.TZ = 'Asia/Shanghai';
import { beforeAll, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';
beforeAll(setup);
const jia = { cur: 0, sets: [{ name: '', birth: '1996-05-20', single: true, shan: '', noHouse: true }] };
it('那五处', async () => { for (const d of ['2026-12-28', '2027-01-06', '2027-01-16', '2027-01-25', '2027-02-03']) { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T19:10:00+08:00`));
    const r = await see('#/today', { ls: { 'huangli.jia.v2': JSON.stringify(jia) }, tag: d }); console.log(d, '｜', r.lines.filter((x: string) => /看明天|看周|看下|约人|约/.test(x)).join(' / ').slice(0, 300)); } }, 900000);
