import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, LucideIcon, Menu, ShieldCheck, X } from 'lucide-react';
import NotificationCenter from '@/components/common/NotificationCenter';
import { useAppDispatch, useAppSelector } from '@/hooks/useAppDispatch';
import { useStackedTables } from '@/hooks/useStackedTables';
import { logout } from '@/store/slices/authSlice';
import { roleName } from '@/lib/permissions';
import './BaseLayout.css';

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
    <nav className="base-layout-nav">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/admin' || to === '/client'}
          className={({ isActive }) => `side-link ${isActive ? 'side-link-active' : ''}`}
        >
          <Icon className="base-layout-icon" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const side = (
    <div className="base-layout-div side-rail">
      <div className="base-layout-div-2">
        <span className="base-layout-span">
          <ShieldCheck className="base-layout-icon" />
        </span>
        <div>
          <p className="base-layout-p">AssureMe</p>
          <p className="base-layout-p-2">{subtitle}</p>
        </div>
      </div>
      {links}
      <div className="base-layout-div-3">
        <p className="base-layout-p-3">
          {user?.firstName} {user?.lastName}
        </p>
        <p className="base-layout-p-2">{roleName(user?.role ?? '')}</p>
        <button type="button" onClick={handleLogout} className="base-layout-button">
          <LogOut className="base-layout-log-out" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="base-layout-div-4">
      <aside className="base-layout-aside">{side}</aside>
      {menuOpen && (
        <div className="base-layout-div-5">
          <button type="button" aria-label="Close menu" className="base-layout-button-2" onClick={() => setMenuOpen(false)} />
          <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} className="base-layout-motion-aside">
            {side}
          </motion.aside>
        </div>
      )}

      <header className="base-layout-header">
        <div className="base-layout-div-6">
          <div className="base-layout-div-7">
            <button
              type="button"
              className="base-layout-button-3 panel"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="base-layout-icon" /> : <Menu className="base-layout-icon" />}
            </button>
            <p className="base-layout-p-4">
              {items.find((i) => i.to === pathname)?.label ?? subtitle}
            </p>
          </div>
          <NotificationCenter />
        </div>
      </header>

      <main ref={main} className="base-layout-main">
        <Outlet />
      </main>

      <nav className="base-layout-nav-2">
        {items.slice(0, 5).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin' || to === '/client'}
            className={({ isActive }) =>
              `base-layout-nav-link ${isActive ? 'base-layout-nav-link-2' : 'base-layout-nav-link-3'}`
            }
          >
            <Icon className="base-layout-icon" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default BaseLayout;
