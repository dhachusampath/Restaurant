const BASE = import.meta.env.VITE_API_URL;

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // expired session: clear it and go to login
    if (token && /token/i.test(data.error || '')) {
      localStorage.clear();
      window.location.assign('/login');
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
