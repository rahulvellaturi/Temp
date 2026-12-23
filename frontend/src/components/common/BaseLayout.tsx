import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, LucideIcon, Menu, ShieldCheck, X } from 'lucide-react';
import NotificationCenter from '@/components/common/NotificationCenter';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { useStackedTables } from '@/hooks/useStackedTables';
import { logout } from '@/store/slices/authSlice';
import { roleName } from '@/lib/permissions';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Sidebar on wide screens, drawer plus bottom tab bar on phones. */
const BaseLayout: React.FC<{ subtitle: string; items: NavItem[] }> = ({ subtitle, items }) => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  useStackedTables(main);

  useEffect(() => setMenuOpen(false), [pathname]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const links = (
    <nav className="flex flex-col gap-1">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/admin' || to === '/client'}
          className={({ isActive }) => `side-link ${isActive ? 'side-link-active' : ''}`}
        >
          <Icon className="h-5 w-5" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const side = (
    <div className="side-rail flex h-full flex-col p-4 text-white">
      <div className="mb-8 flex items-center gap-2 px-2 pt-2">
        <span className="rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-400 p-2">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <p className="font-heading text-lg font-bold leading-tight">AssureMe</p>
          <p className="text-xs text-white/60">{subtitle}</p>
        </div>
      </div>
      {links}
      <div className="mt-auto rounded-2xl bg-white/10 p-3">
        <p className="truncate text-sm font-semibold">
          {user?.firstName} {user?.lastName}
        </p>
        <p className="text-xs text-white/60">{roleName(user?.role ?? '')}</p>
        <button type="button" onClick={handleLogout} className="mt-3 flex items-center gap-2 text-sm text-emerald-300">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{side}</aside>
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} />
          <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} className="relative h-full w-72">
            {side}
          </motion.aside>
        </div>
      )}

      <header className="border-b border-neutral-200">
        <div className="flex h-16 items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border p-2 lg:hidden"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <p className="font-heading font-semibold text-neutral-800">
              {items.find((i) => i.to === pathname)?.label ?? subtitle}
            </p>
          </div>
          <NotificationCenter />
        </div>
      </header>

      <main ref={main} className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-8 lg:pb-8">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t bg-white/95 py-1 backdrop-blur lg:hidden">
        {items.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin' || to === '/client'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] ${isActive ? 'font-semibold text-indigo-600' : 'text-neutral-500'}`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default BaseLayout;
