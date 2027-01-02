// Pure Care Relay rules: every function takes a state and returns a new one.
const MIN = 60000;
export const STAGES = ['Check-in due', 'Overdue', 'Follow-up reminder', 'Family alert'];
const id = () => Math.random().toString(36).slice(2, 9);
const log = (s, text, at) => ({ ...s, timeline: [{ id: id(), text, at }, ...s.timeline].slice(0, 60) });
const open = (kind, at) => ({ id: id(), kind, status: 'open', at, steps: [] });

export function demoState(now = Date.now()) {
  return {
    v: 1, consent: true, intervalH: 12, graceMin: 30, stage: 0, snoozed: false,
    lastCheckIn: now - 8 * 60 * MIN, nextDue: now + 4 * 60 * MIN,
    checkIns: [8, 32, 44, 56, 80, 104, 128].map(h => now - h * 60 * MIN),
    contacts: [{ id: 'c1', name: 'Asha (daughter)', note: 'Demo contact' }, { id: 'c2', name: 'Rohan (son)', note: 'Demo contact' }],
    primary: 'c1', alerts: [],
    timeline: [{ id: 't1', text: 'Meera checked in: I’m okay', at: now - 8 * 60 * MIN }],
  };
}

export function tick(s, now = Date.now()) {
  const late = now - s.nextDue;
  const target = late < 0 ? 0 : Math.min(3, 1 + Math.floor(late / (s.graceMin * MIN)));
  const texts = ['', 'Check-in marked overdue', 'Follow-up reminder shown in Parent mode (not sent)', ''];
  while (s.stage < target) {
    const stage = s.stage + 1;
    let text = texts[stage];
    if (stage === 3) {
      const who = s.contacts.find(c => c.id === s.primary)?.name ?? 'no contact';
      text = s.consent ? `In-app alert created for ${who}` : 'Family alert withheld: sharing is off';
      if (s.consent) s = { ...s, alerts: [open('missed', now), ...s.alerts] };
    }
    s = log({ ...s, stage }, text, now);
  }
  return s;
}

export function advance(s, now = Date.now()) {
  if (s.stage >= 3) return s;
  return tick({ ...s, nextDue: now - s.stage * s.graceMin * MIN }, now);
}

export function checkIn(s, now = Date.now()) {
  const alerts = s.alerts.map(a => a.kind === 'missed' && a.status !== 'resolved'
    ? { ...a, status: 'resolved', steps: [...a.steps, { text: 'Closed by parent check-in', at: now }] } : a);
  const checkIns = [now, ...(s.checkIns ?? [])].slice(0, 200);
  return log({ ...s, alerts, checkIns, stage: 0, snoozed: false, lastCheckIn: now, nextDue: now + s.intervalH * 60 * MIN }, 'Meera checked in: I’m okay', now);
}

export function needHelp(s, now = Date.now()) {
  if (s.alerts.some(a => a.kind === 'help' && a.status !== 'resolved')) return s;
  return log({ ...s, alerts: [open('help', now), ...s.alerts] }, 'Meera asked for help', now);
}

export const canSnooze = s => !s.snoozed && s.stage < 3;
export function snooze(s, now = Date.now()) {
  if (!canSnooze(s)) return s;
  return log({ ...s, snoozed: true, stage: 0, nextDue: Math.max(now, s.nextDue) + 15 * MIN }, 'Reminder postponed 15 minutes', now);
}

const NEXT = { open: ['acknowledged', 'Acknowledged by family'], acknowledged: ['contacted', 'Family recorded contacting Meera'], contacted: ['resolved', 'Alert resolved'] };
export function progress(s, alertId, now = Date.now()) {
  const a = s.alerts.find(x => x.id === alertId);
  if (!a || !NEXT[a.status]) return s;
  const [status, text] = NEXT[a.status];
  s = { ...s, alerts: s.alerts.map(x => x === a ? { ...a, status, steps: [...a.steps, { text, at: now }] } : x) };
  // Resolving a missed alert starts a new cycle without inventing a check-in.
  if (status === 'resolved' && a.kind === 'missed') s = { ...s, stage: 0, snoozed: false, nextDue: now + s.intervalH * 60 * MIN };
  return log(s, text, now);
}

export const MOODS = ['Good', 'Tired', 'Unwell'];
export const setMood = (s, value, now = Date.now()) =>
  MOODS.includes(value) ? log({ ...s, mood: { value, at: now } }, `Meera is feeling: ${value}`, now) : s;

// Check-ins recorded on each of the last 7 local days, oldest first.
export function week(s, now = Date.now()) {
  return [6, 5, 4, 3, 2, 1, 0].map(n => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    const count = (s.checkIns ?? []).filter(t => new Date(t).toDateString() === d.toDateString()).length;
    return { label: d.toLocaleDateString([], { weekday: 'short' }), count };
  });
}

export const ROUTINE = ['Drink water', 'Wear warm clothes', 'Talk to family'];
export const doneToday = (s, now = Date.now()) =>
  s.routine?.day === new Date(now).toDateString() ? s.routine.done : [];
export function toggleRoutine(s, item, now = Date.now()) {
  const done = doneToday(s, now);
  const next = done.includes(item) ? done.filter(x => x !== item) : [...done, item];
  return { ...s, routine: { day: new Date(now).toDateString(), done: next } };
}
export function sendNote(s, text, now = Date.now()) {
  const t = text.trim().slice(0, 140);
  return t ? log({ ...s, note: { text: t, at: now, seen: false } }, 'Family left a note for Meera', now) : s;
}
export const thankNote = (s, now = Date.now()) =>
  s.note && !s.note.seen ? log({ ...s, note: { ...s.note, seen: true } }, 'Meera read the note and said thank you', now) : s;
export const toCsv = s => ['Time,Activity', ...s.timeline.map(t =>
  `"${new Date(t.at).toISOString()}","${t.text.replaceAll('"', '""')}"`)].join('\r\n');

export function setPlan(s, kind, at, now = Date.now()) {
  if (!['Phone call', 'Home visit'].includes(kind) || !(at > now)) return s;
  return log({ ...s, plan: { kind, at } }, `Family planned a ${kind.toLowerCase()}`, now);
}

export const activeHelp = s => s.alerts.find(a => a.kind === 'help' && a.status !== 'resolved');
export function cancelHelp(s, now = Date.now()) {
  const a = activeHelp(s);
  if (!a) return s;
  const done = { ...a, status: 'resolved', steps: [...a.steps, { text: 'Cancelled by Meera', at: now }] };
  return log({ ...s, alerts: s.alerts.map(x => x === a ? done : x) }, 'Meera cancelled the help request', now);
}
