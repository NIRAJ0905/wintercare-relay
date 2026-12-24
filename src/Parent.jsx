import { Check, HandHelping, Clock, GlassWater, Shirt, Phone } from 'lucide-react';
import { checkIn, needHelp, snooze, canSnooze } from './relay.js';
import { when } from './ui.jsx';

export default function Parent({ state, act, confirm }) {
  const helping = state.alerts.some(a => a.kind === 'help' && a.status !== 'resolved');
  return <div className="parent">
    <h2>Hello, Meera. How are you today?</h2>
    {state.stage > 0 && <p className="warn" role="alert">Your check-in is waiting. Tap “I’m okay” if you are well.</p>}
    <button className="big primary" onClick={() => act(s => checkIn(s), 'Thank you. Your check-in is saved.')}><Check aria-hidden /> I’m okay</button>
    <button className="big help" disabled={helping} onClick={() => confirm({ text: 'Ask your family for help? This demo adds an alert to Family mode but sends no message. If it is urgent, phone someone now.', yes: 'Yes, I need help', run: () => act(s => needHelp(s), 'Help request added to Family mode. No message was sent.') })}><HandHelping aria-hidden /> {helping ? 'Help requested' : 'I need help'}</button>
    <button className="big" disabled={!canSnooze(state)} onClick={() => act(s => snooze(s), 'We’ll remind you in 15 minutes while this app is open.')}><Clock aria-hidden /> Remind me later</button>
    <dl><div><dt>Last check-in</dt><dd>{state.lastCheckIn ? when(state.lastCheckIn) : 'None yet'}</dd></div><div><dt>Next check-in</dt><dd>{when(state.nextDue)}</dd></div></dl>
    <h3>Winter reminders</h3>
    <ul className="tips"><li><GlassWater aria-hidden /> Stay hydrated.</li><li><Shirt aria-hidden /> Wear warm clothing.</li><li><Phone aria-hidden /> Stay connected with family.</li></ul>
    <label className="consent"><input type="checkbox" checked={state.consent} onChange={e => { const consent = e.target.checked; act(s => ({ ...s, consent }), consent ? 'Sharing is on.' : 'Sharing is off.'); }} /> Tell my family if I miss a check-in</label>
  </div>;
}
