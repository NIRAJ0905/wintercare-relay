import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/relay.js';

test('full relay: overdue, reminder, alert, resolve', () => {
  let s = r.demoState(1e12);
  const last = s.lastCheckIn;
  for (let i = 1; i <= 3; i++) { s = r.advance(s, 1e12); assert.equal(s.stage, i); }
  assert.equal(s.alerts.length, 1);
  for (let i = 0; i < 3; i++) s = r.progress(s, s.alerts[0].id, 1e12);
  assert.equal(s.alerts[0].status, 'resolved');
  assert.equal(s.stage, 0);
  assert.equal(s.lastCheckIn, last);
});
test('consent off withholds missed alert; help still shared once', () => {
  let s = { ...r.demoState(1e12), consent: false };
  s = r.tick(s, s.nextDue + 3600000);
  assert.equal(s.alerts.length, 0);
  s = r.needHelp(r.needHelp(s));
  assert.equal(s.alerts.length, 1);
});
test('snooze works once; check-in closes missed alert', () => {
  let s = r.snooze(r.demoState(1e12), 1e12);
  assert.equal(r.snooze(s), s);
  s = r.checkIn(r.tick(s, s.nextDue + 7200000));
  assert.equal(s.alerts[0].status, 'resolved');
});
test('mood and weekly count, including old saved data', () => {
  let s = r.setMood(r.demoState(1e12), 'Tired', 1e12);
  assert.equal(s.mood.value, 'Tired');
  const before = r.week(s, 1e12)[6].count;
  assert.equal(r.week({ ...s, checkIns: undefined }, 1e12)[6].count, 0);
  s = r.checkIn(s, 1e12);
  assert.equal(r.week(s, 1e12)[6].count, before + 1);
});
test('routine, note and CSV', () => {
  let s = r.toggleRoutine(r.demoState(1e12), 'Drink water', 1e12);
  assert.equal(r.doneToday(s, 1e12).length, 1);
  assert.equal(r.doneToday(s, 1e12 + 172800000).length, 0);
  s = r.thankNote(r.sendNote(s, ' Say "hi" '));
  assert.ok(s.note.seen);
  s = { ...s, timeline: [{ at: 1e12, text: 'a "b"' }] };
  assert.ok(r.toCsv(s).endsWith('"a ""b"""'));
});
test('plans must be in the future and a known type', () => {
  const s = r.demoState(1e12);
  assert.equal(r.setPlan(s, 'Phone call', 1e12 - 1, 1e12), s);
  assert.equal(r.setPlan(s, 'Other', 2e12, 1e12), s);
  assert.equal(r.setPlan(s, 'Home visit', 2e12, 1e12).plan.kind, 'Home visit');
});
test('parent can cancel help and ask again', () => {
  let s = r.cancelHelp(r.needHelp(r.demoState()));
  assert.equal(r.activeHelp(s), undefined);
  assert.ok(r.activeHelp(r.needHelp(s)));
});
