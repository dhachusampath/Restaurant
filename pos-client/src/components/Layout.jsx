import { NavLink, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const LINKS = [
  { to: '/', label: 'Menu and orders' },
  { to: '/manage-menu', label: 'Manage menu', roles: ['MANAGER', 'ADMIN'] },
  { to: '/tables', label: 'Tables', roles: ['WAITER', 'MANAGER', 'ADMIN'] },
  { to: '/activity', label: 'Activity', roles: ['MANAGER', 'ADMIN'] },
  { to: '/assistant', label: 'Assistant' },
];

export default function Layout({ roles, children }) {
  const { staff, logout } = useAuth();
  if (!staff) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(staff.role)) return <Navigate to="/" replace />;

  return (
    <div className="shell">
      <aside>
        <h2>Service desk</h2>
        <nav>
          {LINKS.filter((l) => !l.roles || l.roles.includes(staff.role)).map((l) => (
            <NavLink key={l.to} to={l.to} end>{l.label}</NavLink>
          ))}
        </nav>
        <div className="who">
          <strong>{staff.username}</strong>
          <small>{staff.role.toLowerCase()}</small>
          <button className="ghost" onClick={logout}>Log out</button>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}
