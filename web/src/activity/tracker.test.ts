import {describe, expect, it, vi} from 'vitest';
import {createActivityTracker} from './tracker';
import {istDay} from './ActivityLedger';

describe('IDS usage identity and counting', () => {
  it('uses the stable account ID, never submits an actor or form values, and deduplicates repeated interactions', async () => {
    const rpc = vi.fn().mockResolvedValue(null);
    const sink = {identify: vi.fn(), reset: vi.fn(), capture: vi.fn()};
    const tracker = createActivityTracker(rpc, sink);
    tracker.section('attendance');
    expect(rpc).not.toHaveBeenCalled();
    tracker.identity('account-one', 'Teacher');
    tracker.section('attendance'); tracker.section('attendance');
    await Promise.resolve();
    tracker.section('attendance');
    expect(sink.identify).toHaveBeenCalledWith('account-one');
    expect(rpc).toHaveBeenCalledExactlyOnceWith('record_ids_usage', {p_section: 'attendance'});
    expect(sink.capture).toHaveBeenCalledExactlyOnceWith('ids_section_used', {section: 'attendance', role: 'Teacher'});
  });
  it('rolls over at midnight IST on genuine interaction and separates account switches', async () => {
    let time = Date.parse('2026-12-24T18:29:59Z');
    const rpc = vi.fn().mockResolvedValue(null);
    const tracker = createActivityTracker(rpc, undefined, () => time);
    tracker.identity('a'); tracker.section('overview'); await Promise.resolve();
    time += 2000; tracker.section('overview'); await Promise.resolve();
    tracker.identity('b'); tracker.section('overview');
    expect(rpc).toHaveBeenCalledTimes(3);
    expect(istDay(time)).toBe('2026-12-25');
  });
  it('isolates telemetry failure, throttles retries, and does not track after sign-out', async () => {
    let time = 1000;
    const rpc = vi.fn().mockRejectedValue(new Error('missing API'));
    const tracker = createActivityTracker(rpc, {identify() { throw Error(); }, reset() {}, capture() { throw Error(); }}, () => time);
    tracker.identity('a'); tracker.section('overview');
    await new Promise(resolve => setTimeout(resolve, 0));
    tracker.section('overview'); expect(rpc).toHaveBeenCalledTimes(1);
    time += 60_001; tracker.section('overview');
    tracker.identity(null); tracker.section('profiles');
    expect(rpc).toHaveBeenCalledTimes(2);
  });
  it('deduplicates acknowledged retries by operation/request without sending the request ID', () => {
    const capture = vi.fn();
    const tracker = createActivityTracker(vi.fn(), {identify() {}, reset() {}, capture});
    tracker.identity('a', 'Leadership');
    tracker.saved('attendance', 'save_important_day', 'request-one');
    tracker.saved('attendance', 'save_important_day', 'request-one');
    expect(capture).toHaveBeenCalledExactlyOnceWith('ids_save_acknowledged', {section: 'attendance', operation: 'save_important_day', role: 'Leadership'});
  });
});
