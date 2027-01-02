import { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { demoState, tick } from './relay.js';
import Parent from './Parent.jsx';
import Family from './Family.jsx';
import { Confirm } from './ui.jsx';

const KEY = 'wintercare-v1';
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.v === 1 && Array.isArray(s.alerts) && Array.isArray(s.contacts) && Array.isArray(s.timeline)) return s;
  } catch { /* unreadable data: fall back to the demo */ }
  return demoState();
}

export default function App() {
  const [state, setState] = useState(load);
  const [mode, setMode] = useState('parent');
  const [toast, setToast] = useState('');
  const [ask, setAsk] = useState(null);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); setSaveError(false); } catch { setSaveError(true); }
  }, [state]);
  useEffect(() => {
    const run = () => setState(s => tick(s));
    run();
    const t = setInterval(run, 5000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);

  useEffect(() => { document.documentElement.classList.toggle('large', !!state.large); }, [state.large]);

  useEffect(() => { document.documentElement.classList.toggle('contrast', !!state.contrast); }, [state.contrast]);
  useEffect(() => {
    if (!state.notify || !state.stage || window.Notification?.permission !== 'granted') return;
    try { new Notification('WinterCare Relay', { body: 'Your check-in is waiting.', tag: 'checkin' }); } catch { /* some phone browsers block page pop-ups; the on-screen warning remains */ }
  }, [state.notify, state.stage]);

  const act = (fn, message) => { setState(fn); setToast(message); };
  const props = { state, act, confirm: setAsk };
  const openCount = state.alerts.filter(a => a.status !== 'resolved').length;
  return <>
    <header>
      <div><h1><Snowflake aria-hidden /> WinterCare Relay</h1><p>Care without surveillance. Support before it becomes urgent.</p></div>
      <nav aria-label="Mode">{['parent', 'family'].map(m =>
        <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'parent' ? 'Parent' : 'Family'}{m === 'family' && openCount > 0 && <b>{openCount}</b>}</button>)}</nav>
    </header>
    <main>
      {saveError && <p className="warn" role="alert">Changes can’t be saved in this browser. They’ll be lost on reload.</p>}
      {mode === 'parent' ? <Parent {...props} /> : <Family {...props} />}
      <footer>Demo with fictional people, stored only in this browser. No messages are sent. Not a medical or emergency service: in an emergency, call your local emergency number.</footer>
    </main>
    <div role="status" className="toast">{toast && <span>{toast}</span>}</div>
    <Confirm ask={ask} close={() => setAsk(null)} />
  </>;
}
