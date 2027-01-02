import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { advance, progress, demoState, tick, week, sendNote, ROUTINE, doneToday, toCsv, setPlan } from './relay.js';
import { Track, when } from './ui.jsx';

const BUTTON = { open: 'Acknowledge', acknowledged: 'I contacted Meera', contacted: 'Resolve alert' };
const title = a => a.kind === 'help' ? 'Meera asked for help' : 'Missed check-in';

export default function Family({ state, act, confirm }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(state)], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'wintercare-activity.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const [kind, setKind] = useState('Phone call');
  const [date, setDate] = useState('');
  const active = state.alerts.filter(a => a.status !== 'resolved');
  const past = state.alerts.filter(a => a.status === 'resolved');
  // With sharing off, family sees no check-in details, only explicit help requests.
  const shared = state.consent;
  const status = active.some(a => a.kind === 'help') ? 'Needs help' : !shared ? 'Sharing is off' : active.length ? 'Missed check-in' : state.stage ? 'Check-in overdue' : 'On schedule';
  const set = (key, min, max) => e => {
    const n = Number(e.target.value);
    if (!(n >= min && n <= max)) return setError(`Enter a number from ${min} to ${max}.`);
    setError('');
    act(s => ({ ...s, [key]: n }), key === 'intervalH' ? 'Saved. Applies from the next check-in.' : 'Grace period saved.');
  };
  const add = e => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setError('Enter a fictional name.');
    setError(''); setName('');
    act(s => ({ ...s, contacts: [...s.contacts, { id: 'c' + Date.now(), name: n, note: 'Demo contact' }] }), 'Contact added.');
  };
  return <div className="family">
    <section className={'wide status' + (status === 'On schedule' ? '' : ' attention')}>
      <h2>Meera: {status}</h2>
      {shared ? <><p>Last check-in {state.lastCheckIn ? when(state.lastCheckIn) : 'none yet'}. Next due {when(state.nextDue)}.{state.stage > 0 && ' This check-in has been missed so far.'}</p>
        {state.mood && <p>Feeling: <b>{state.mood.value}</b> ({when(state.mood.at)})</p>}<Track stage={state.stage} /></> : <p>Meera has turned off check-in sharing.</p>}
      <div className="sim"><span><b>Simulation</b> Skip the wait and move to the next stage.</span>
        <button disabled={state.stage >= 3} onClick={() => act(s => advance(s), 'Demo: moved to the next stage.')}>Advance stage</button></div>
    </section>
    {shared && <section className="wide"><h3>Check-ins in the last 7 days (includes demo data)</h3>
      <ol className="week">{week(state).map(d => <li key={d.label} className={d.count ? 'yes' : ''}>{d.label}<b>{d.count}</b></li>)}</ol>
    </section>}
    <section><h3>Notification centre</h3>
      {!active.length && <p className="empty">No open alerts. Use “Advance stage” three times to try the relay.</p>}
      {active.map(a => <article key={a.id}><h4>{title(a)}</h4><p>{when(a.at)}, {a.status}</p>
        {a.steps.map(x => <small key={x.text}>{x.text}, {when(x.at)}</small>)}
        <button className="primary" onClick={() => a.status === 'contacted'
          ? confirm({ text: 'Resolve this alert?', yes: 'Resolve', run: () => act(s => progress(s, a.id), 'Alert resolved.') })
          : act(s => progress(s, a.id), 'Alert updated.')}>{BUTTON[a.status]}</button></article>)}
      <h3>Alert history</h3>
      {!past.length && <p className="empty">Resolved alerts will appear here.</p>}
      {past.map(a => <details key={a.id}><summary>{title(a)}, {when(a.at)}</summary>{a.steps.map(x => <small key={x.text}>{x.text}, {when(x.at)}</small>)}</details>)}
    </section>
    <section><h3>Activity and check-in history</h3>
      {shared ? <><button onClick={download}>Download report (CSV)</button><ul className="timeline">{state.timeline.map(t => <li key={t.id}>{t.text}<small>{when(t.at)}</small></li>)}</ul></> : <p className="empty">Hidden while sharing is off.</p>}
    </section>
    <section><h3>Send a note to Meera</h3>
      <form onSubmit={e => { e.preventDefault(); if (!note.trim()) return; act(s => sendNote(s, note), 'Note added to Parent mode.'); setNote(''); }}>
        <label>Your note<textarea value={note} maxLength={140} rows={3} onChange={e => setNote(e.target.value)} /></label><button>Send note</button></form>
      {state.note && <p>Last note: “{state.note.text}” ({state.note.seen ? 'Meera said thank you' : 'not yet thanked'})</p>}
      {shared && <p>Routine today: <b>{doneToday(state).length} of {ROUTINE.length}</b></p>}
    </section>
    <section><h3>Plan a call or visit</h3>
      <form onSubmit={e => { e.preventDefault(); const at = new Date(date).getTime(); if (!(at > Date.now())) return setError('Choose a future date and time.'); setError(''); setDate(''); act(s => setPlan(s, kind, at), 'Shown in Parent mode.'); }}>
        <label className="field">Type<select value={kind} onChange={e => setKind(e.target.value)}><option>Phone call</option><option>Home visit</option></select></label>
        <label className="field">Date and time<input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} /></label>
        <button>Save plan</button></form>
      {error && <p className="warn">{error}</p>}
      {state.plan?.at > Date.now() && <p>Next: {state.plan.kind}, {when(state.plan.at)}</p>}
    </section>
    <section className="wide"><h3>Settings</h3>
      <div className="row">
        <label>Check-in every (hours)<input type="number" min="1" max="72" key={'i' + state.intervalH} defaultValue={state.intervalH} onBlur={set('intervalH', 1, 72)} /></label>
        <label>Grace period (minutes)<input type="number" min="1" max="240" key={'g' + state.graceMin} defaultValue={state.graceMin} onBlur={set('graceMin', 1, 240)} /></label>
      </div>
      <h3>Family contacts</h3>
      {state.contacts.map(c => <div className="contact" key={c.id}>
        <label><input type="radio" name="primary" checked={state.primary === c.id} onChange={() => act(s => ({ ...s, primary: c.id }), `${c.name} is now nominated.`)} /> {c.name}<small>{c.note}</small></label>
        <button aria-label={'Remove ' + c.name} disabled={state.primary === c.id} onClick={() => confirm({ text: `Remove ${c.name}?`, yes: 'Remove', run: () => act(s => ({ ...s, contacts: s.contacts.filter(x => x.id !== c.id) }), 'Contact removed.') })}><Trash2 size={18} aria-hidden /></button></div>)}
      <form className="row" onSubmit={add}><label>New demo contact<input value={name} maxLength={40} onChange={e => setName(e.target.value)} /></label><button>Add contact</button></form>
      {error && <p className="warn" role="alert">{error}</p>}
      <button onClick={() => confirm({ text: 'Reset everything to the starting demo data?', yes: 'Reset', run: () => act(() => tick(demoState()), 'Demo data reset.') })}>Reset demo data</button>
    </section>
  </div>;
}
