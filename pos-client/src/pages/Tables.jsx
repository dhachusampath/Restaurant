import { useState } from 'react';
import { api } from '../api.js';

const STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING'];

export default function Tables() {
  // The API has no "get tables" route yet, so this shows changes made on this device.
  const [tables, setTables] = useState(() =>
    JSON.parse(localStorage.getItem('tables') || 'null') ||
    Array.from({ length: 12 }, (_, i) => ({ n: i + 1, status: '', capacity: 4 })));
  const [error, setError] = useState('');

  async function update(t, change) {
    const next = { ...t, status: t.status || 'AVAILABLE', ...change };
    try {
      await api(`/tables/${t.n}`, { method: 'PUT', body: { status: next.status, capacity: next.capacity } });
      setTables((list) => {
        const out = list.map((x) => (x.n === t.n ? next : x));
        localStorage.setItem('tables', JSON.stringify(out));
        return out;
      });
      setError('');
    } catch (e) { setError(e.message); }
  }
  return (
    <>
      <h1>Tables</h1>
      <p className="muted">Shows updates made on this device.</p>
      {error && <p className="error">{error}</p>}
      <div className="grid">
        {tables.map((t) => (
          <article key={t.n} className={`table ${t.status}`}>
            <h3>Table {t.n}</h3>
            <select aria-label={`Status of table ${t.n}`} value={t.status} onChange={(e) => update(t, { status: e.target.value })}>
              <option value="" disabled>Set status</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}
            </select>
            <label>Seats
              <select value={t.capacity} onChange={(e) => update(t, { capacity: Number(e.target.value) })}>
                {[2, 4, 6, 8].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </article>
        ))}
      </div>
    </>
  );
}
