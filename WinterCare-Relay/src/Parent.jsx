import { Check, HandHelping, Clock, GlassWater, Shirt, Phone, Volume2, Smile, Meh, Frown, Type } from 'lucide-react';
import { checkIn, needHelp, snooze, canSnooze, setMood, MOODS, ROUTINE, doneToday, toggleRoutine, thankNote, activeHelp, cancelHelp } from './relay.js';
import { when } from './ui.jsx';

export default function Parent({ state, act, confirm }) {
  const helping = state.alerts.some(a => a.kind === 'help' && a.status !== 'resolved');
  const read = () => {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(`Hello Meera. ${state.stage > 0 ? 'Your check-in is waiting.' : ''} Your next check-in is ${when(state.nextDue)}. You can press I am okay, I need help, or remind me later.`));
  };
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const friendly = t => {
    if (!t) return 'None yet';
    const d = new Date(t), today = new Date();
    const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return days === 0 ? `Today, ${time}` : days === 1 ? `Tomorrow, ${time}` : days === -1 ? `Yesterday, ${time}` : when(t);
  };
  const askHelp = () => confirm({ text: 'Ask your family for help? This demo adds an alert to Family mode but sends no message. If it is urgent, phone someone now.', yes: 'Yes, I need help', run: () => act(s => needHelp(s), 'Help request added to Family mode. No message was sent.') });
  const faces = { Good: Smile, Tired: Meh, Unwell: Frown };
  return <div className="parent">
    <div className="hero">
      <p>{new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h2>{greeting}, Meera</h2>
      <p>How are you today?</p>
      <div className="row">
        {'speechSynthesis' in window && <button onClick={read}><Volume2 aria-hidden /> Read aloud</button>}
        <button aria-pressed={!!state.large} onClick={() => act(s => ({ ...s, large: !s.large }), 'Text size changed.')}><Type aria-hidden /> Larger text</button>
        <button aria-pressed={!!state.contrast} onClick={() => act(s => ({ ...s, contrast: !s.contrast }), 'Contrast changed.')}>High contrast</button>
        {'Notification' in window && <button aria-pressed={!!state.notify} onClick={async () => {
          if (state.notify) return act(s => ({ ...s, notify: false }), 'Reminder pop-ups are off.');
          const ok = await Notification.requestPermission() === 'granted';
          act(s => ({ ...s, notify: ok }), ok ? 'Pop-ups are on while this app is open.' : 'Your browser did not allow pop-ups.');
        }}>Reminder pop-ups</button>}
      </div>
    </div>
    <div className="actions">
    {activeHelp(state) && <section className="card note" role="status"><h3>Your help request</h3>
      <p>{{ open: 'Your family has not seen it yet. If it is urgent, phone someone now.', acknowledged: 'Your family has seen it.', contacted: 'Your family has recorded that they contacted you.' }[activeHelp(state).status]}</p>
      <button onClick={() => confirm({ text: 'Cancel your help request?', yes: 'Yes, cancel it', run: () => act(s => cancelHelp(s), 'Help request cancelled.') })}>I no longer need help</button></section>}
    {state.plan?.at > Date.now() && <section className="card note"><h3>Coming up</h3><p>{state.plan.kind} from your family: <b>{friendly(state.plan.at)}</b></p></section>}
    {state.note && <section className="card note"><h3>A note from your family</h3><p>{state.note.text}</p>
      <button disabled={state.note.seen} onClick={() => act(s => thankNote(s), 'Thank you recorded in this demo.')}>{state.note.seen ? 'Thanked' : 'Say thank you'}</button></section>}
    {state.stage > 0 && <p className="warn" role="alert">Your check-in is waiting. Tap “I’m okay” if you are well.</p>}
    <button className="big primary" onClick={() => act(s => checkIn(s), 'Thank you. Your check-in is saved.')}><i><Check aria-hidden /></i><span>I’m okay<small>Save my check-in</small></span></button>
    <button className="big help" disabled={helping} onClick={askHelp}><i><HandHelping aria-hidden /></i><span>{helping ? 'Help requested' : 'I need help'}<small>{helping ? 'If urgent, phone someone now' : 'Add a family alert'}</small></span></button>
    <button className="big later" disabled={!canSnooze(state)} onClick={() => act(s => snooze(s), 'We’ll remind you in 15 minutes while this app is open.')}><i><Clock aria-hidden /></i><span>Remind me later<small>In 15 minutes</small></span></button>
    </div>
    <div className="side">
    <section className="card"><h3>Today’s routine: {doneToday(state).length} of {ROUTINE.length}</h3>
      {ROUTINE.map(r => <label key={r} className="consent"><input type="checkbox" checked={doneToday(state).includes(r)} onChange={() => act(s => toggleRoutine(s, r), 'Routine updated.')} /> {r}</label>)}</section>
    <section className="card"><h3>How are you feeling?</h3>
      <div className="moods">{MOODS.map(m => { const Face = faces[m]; return <button key={m} aria-pressed={state.mood?.value === m} onClick={() => act(s => setMood(s, m), state.consent ? 'Saved. Your family can see this.' : 'Saved. Sharing is off.')}><Face size={40} aria-hidden />{m}</button>; })}</div>
      {state.mood?.value === 'Unwell' && <p className="warn">If you need someone, press “I need help” or phone them.</p>}
    </section>
    <dl><div><dt>Last check-in</dt><dd>{friendly(state.lastCheckIn)}</dd></div><div><dt>Next check-in</dt><dd>{friendly(state.nextDue)}</dd></div></dl>
    <section className="card"><h3>Winter reminders</h3>
      <ul className="tips"><li><GlassWater aria-hidden /> Stay hydrated.</li><li><Shirt aria-hidden /> Wear warm clothing.</li><li><Phone aria-hidden /> Stay connected with family.</li></ul></section>
    <label className="consent card"><input type="checkbox" checked={state.consent} onChange={e => { const consent = e.target.checked; act(s => ({ ...s, consent }), consent ? 'Sharing is on.' : 'Sharing is off.'); }} /> Tell my family if I miss a check-in</label>
    </div>
  </div>;
}
