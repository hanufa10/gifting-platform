import { useEffect, useState, createContext, useContext } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Inbox, Package, FileText, Building2, BarChart3, LogOut } from 'lucide-react';
import { api } from '../../services/api.js';
import { Spinner } from '../../components/ui.jsx';
import { brand } from '../../config/brand.config.js';

const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);

const nav = [
  ['/admin', 'Dashboard', LayoutDashboard, true],
  ['/admin/inquiries', 'Inquiries', Inbox],
  ['/admin/quotations', 'Quotations and orders', FileText],
  ['/admin/products', 'Products', Package],
  ['/admin/customers', 'Customers', Building2],
  ['/admin/analytics', 'Market report', BarChart3],
];

export default function AdminLayout() {
  const [admin, setAdmin] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    api.get('/admin/me').then((d) => setAdmin(d.admin)).catch(() => navigate('/admin/login', { replace: true }));
  }, [navigate]);

  async function logout() {
    await api.post('/admin/logout').catch(() => {});
    navigate('/admin/login', { replace: true });
  }
  if (!admin) return <Spinner />;
  return (
    <AdminCtx.Provider value={admin}>
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="bg-navy p-4 text-ivory md:w-60 md:shrink-0">
          <p className="font-serif text-xl">{brand.shortName}</p>
          <p className="mb-4 text-xs text-ivory/60">Admin</p>
          <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Admin">
            {nav.map(([to, label, Icon, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-sm px-3 py-2 text-sm ${isActive ? 'bg-ivory/15' : 'hover:bg-ivory/10'}`}><Icon className="h-4 w-4" />{label}</NavLink>
            ))}
          </nav>
          <div className="mt-6 border-t border-ivory/15 pt-4 text-xs"><p>{admin.name}</p><button onClick={logout} className="mt-2 flex items-center gap-1 text-ivory/80 hover:text-gold"><LogOut className="h-3 w-3" /> Sign out</button></div>
        </aside>
        <main className="min-w-0 flex-1 p-5 md:p-8"><Outlet /></main>
      </div>
    </AdminCtx.Provider>
  );
}
