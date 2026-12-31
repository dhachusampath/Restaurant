export default function Ticket({ table, setTable, items, onQty, onSend, busy, note }) {
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return (
    <section className="ticket">
      <h3>Order ticket</h3>
      <label>Table
        <select value={table} onChange={(e) => setTable(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      {items.length === 0 && <p className="muted">Tap a dish to add it.</p>}
      {items.map((i) => (
        <div className="line" key={i.name}>
          <span>{i.name}</span>
          <span className="qty">
            <button aria-label={`Remove one ${i.name}`} onClick={() => onQty(i, -1)}>−</button>
            {i.quantity}
            <button aria-label={`Add one ${i.name}`} onClick={() => onQty(i, 1)}>+</button>
          </span>
          <b>₹{(i.price * i.quantity).toFixed(0)}</b>
        </div>
      ))}
      <div className="line total"><span>Total</span><b>₹{total.toFixed(2)}</b></div>
      <button className="primary" disabled={!items.length || busy} onClick={onSend}>
        {busy ? 'Sending…' : 'Send to kitchen'}
      </button>
      {note && <p role="status">{note}</p>}
    </section>
  );
}
