import { useEffect, useRef } from 'react';
import { STAGES } from './relay.js';
export const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function Track({ stage }) {
  return <ol className="track" aria-label="Care Relay stages">{STAGES.map((n, i) =>
    <li key={n} className={i < stage ? 'done' : i === stage ? 'now' : ''} aria-current={i === stage ? 'step' : undefined}>{n}</li>)}</ol>;
}

export function Confirm({ ask, close }) {
  const ref = useRef(null);
  useEffect(() => { if (ask && !ref.current.open) ref.current.showModal(); }, [ask]);
  if (!ask) return null;
  return <dialog ref={ref} onClose={close}><p>{ask.text}</p>
    <button onClick={close}>Cancel</button> <button className="primary" onClick={() => { ask.run(); close(); }}>{ask.yes}</button></dialog>;
}
