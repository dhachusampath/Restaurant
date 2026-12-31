import { useState } from 'react';
import { api } from '../api.js';

export default function AddDish({ category, onAdded }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/menu', { method: 'POST', body: { name, category, price: Number(price) } });
      setName('');
      setPrice('');
      onAdded();
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  return (
    <form className="tabs" onSubmit={submit}>
      <input aria-label="Dish name" placeholder={`New dish in ${category}`} required value={name} onChange={(e) => setName(e.target.value)} />
      <input aria-label="Price in rupees" placeholder="Price ₹" type="number" min="1" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
      <button className="primary" disabled={busy}>Add dish</button>
      {error && <span className="error">{error}</span>}
    </form>
  );
}
