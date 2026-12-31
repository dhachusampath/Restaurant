import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import AddDish from '../components/AddDish.jsx';

export default function ManageMenu() {
  const [category, setCategory] = useState('beverages');
  const [dishes, setDishes] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api(`/menu/${category}`)
      .then((r) => { setDishes(r.data); setError(''); })
      .catch((e) => setError(e.message));
  }, [category]);
  useEffect(() => { setDishes([]); load(); }, [load]);

  return (
    <>
      <h1>Manage menu</h1>
      <div className="tabs">
        {['beverages', 'pizzas', 'desserts'].map((c) => (
          <button key={c} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>
      <AddDish key={category} category={category} onAdded={load} />
      {error && <p className="error">{error}</p>}
      <ul className="logs">
        {dishes.map((d) => <li key={d.id}><span>{d.name}</span><b>₹{Number(d.price).toFixed(0)}</b></li>)}
      </ul>
    </>
  );
}
