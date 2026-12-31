import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Ticket from '../components/Ticket.jsx';

const CATEGORIES = ['beverages', 'pizzas', 'desserts'];

export default function Order() {
  const { staff } = useAuth();
  const canOrder = staff.role !== 'KITCHEN';
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [menu, setMenu] = useState([]);
  const [status, setStatus] = useState('Loading menu…');
  const [items, setItems] = useState([]);
  const [table, setTable] = useState(1);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    let active = true; // ignore late replies after switching category
    setMenu([]);
    setStatus('Loading menu…');
    api(`/menu/${category}`)
      .then((r) => { if (active) { setMenu(r.data); setStatus(r.data.length ? '' : 'No dishes in this category yet.'); } })
      .catch((e) => active && setStatus(e.message));
    return () => { active = false; };
  }, [category]);

  function changeQty(dish, delta) {
    setNote('');
    setItems((list) => {
      const found = list.find((i) => i.name === dish.name);
      if (!found) return [...list, { name: dish.name, price: Number(dish.price), quantity: 1 }];
      return list
        .map((i) => (i.name === dish.name ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
    });
  }
  async function markOccupied(n) {
    const saved = JSON.parse(localStorage.getItem('tables') || 'null') ||
      Array.from({ length: 12 }, (_, i) => ({ n: i + 1, status: '', capacity: 4 }));
    const capacity = saved.find((t) => t.n === n).capacity;
    await api(`/tables/${n}`, { method: 'PUT', body: { status: 'OCCUPIED', capacity } });
    localStorage.setItem('tables', JSON.stringify(
      saved.map((t) => (t.n === n ? { ...t, status: 'OCCUPIED' } : t))));
  }
  async function send() {
    setBusy(true);
    try {
      const r = await api('/orders', { method: 'POST', body: { tableNumber: table, items } });
      setItems([]);
      setNote(`Order ${r.orderNumber} sent for table ${r.tableNumber}.`);
      markOccupied(table).catch(() => {}); // the order is already sent
    } catch (e) { setNote(e.message); }
    setBusy(false);
  }
  return (
    <div className={canOrder ? 'order' : ''}>
      <div>
        <h1>Menu</h1>
        <div className="tabs">
          {CATEGORIES.map((c) => (
            <button key={c} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        {status && <p className="muted">{status}</p>}
        <div className="grid">
          {menu.map((d) => (
            <button className="dish" key={d.id} disabled={!canOrder} onClick={() => changeQty(d, 1)}>
              <span>{d.name}</span><b>₹{Number(d.price).toFixed(0)}</b>
            </button>
          ))}
        </div>
      </div>
      {canOrder && <Ticket {...{ table, setTable, items, busy, note }} onQty={changeQty} onSend={send} />}
    </div>
  );
}
