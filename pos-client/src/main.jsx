import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Order from './pages/Order.jsx';
import Tables from './pages/Tables.jsx';
import Activity from './pages/Activity.jsx';
import Assistant from './pages/Assistant.jsx';
import ManageMenu from './pages/ManageMenu.jsx';
import './styles.css';

export const FLOOR = ['WAITER', 'MANAGER', 'ADMIN'];
const only = (roles, page) => <Layout roles={roles}>{page}</Layout>;

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={only(null, <Order />)} />
        <Route path="/manage-menu" element={only(['MANAGER', 'ADMIN'], <ManageMenu />)} />
        <Route path="/tables" element={only(FLOOR, <Tables />)} />
        <Route path="/activity" element={only(['MANAGER', 'ADMIN'], <Activity />)} />
        <Route path="/assistant" element={only(null, <Assistant />)} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);
