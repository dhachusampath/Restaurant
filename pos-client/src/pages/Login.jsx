import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { staff, login } = useAuth();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (staff) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await login(form.username, form.password); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  const field = (name, type) => (
    <label>{name === 'username' ? 'Username' : 'Password'}
      <input type={type} required value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </label>
  );
  return (
    <div className="login">
      <form onSubmit={submit}>
        <h1>Start your shift</h1>
        {field('username', 'text')}
        {field('password', 'password')}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </div>
  );
}
