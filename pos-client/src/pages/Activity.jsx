import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Activity() {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Loading…');
  const load = useCallback(() => {
    api('/activities')
      .then((r) => { setLogs(r.activities); setStatus(r.activities.length ? '' : 'No activity yet. Send an order to see it here.'); })
      .catch((e) => setStatus(e.message));
  }, []);
  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <>
      <h1>Activity</h1>
      {status && <p className="muted">{status}</p>}
      <ul className="logs">
        {logs.map((l, i) => (
          <li key={l.timestamp + i}><span>{l.activity}</span><time>{new Date(l.timestamp).toLocaleTimeString()}</time></li>
        ))}
      </ul>
    </>
  );
}
