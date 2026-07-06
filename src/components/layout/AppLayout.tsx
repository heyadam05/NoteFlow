import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FiClock,
  FiFolder,
  FiHash,
  FiHome,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiSearch,
  FiSettings,
  FiStar,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import type { Settings } from '../../shared/types';
import './AppLayout.css';

const links = [
  ['All Notes', '/', FiHome],
  ['Pinned', '/pinned', FiStar],
  ['Recent', '/recent', FiClock],
  ['Categories', '/categories', FiFolder],
  ['Tags', '/tags', FiHash],
  ['Trash', '/trash', FiTrash2],
] as const;

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    api<{ settings: Settings }>('/settings').then(({ settings }) => {
      document.documentElement.dataset.theme = settings.theme;
      document.documentElement.style.setProperty('--primary', settings.accentColor);
    });
  }, []);
  const close = () => setMobileOpen(false);
  return (
    <div className="app-shell">
      <button
        className="mobile-menu icon-button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <FiMenu />
      </button>
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <span>🪶</span>
          <strong>NoteFlow</strong>
          <button className="mobile-close" onClick={close}>
            <FiX />
          </button>
        </div>
        <nav>
          {links.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={close}>
              <Icon /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/settings" onClick={close}>
            <FiSettings /> Settings
          </NavLink>
          <button onClick={() => void logout().then(() => navigate('/login'))}>
            <FiLogOut /> Sign out
          </button>
        </div>
      </aside>
      {mobileOpen && <button className="backdrop" onClick={close} aria-label="Close menu" />}
      <div className="app-main">
        <header className="topbar">
          <label className="search">
            <FiSearch />
            <input
              aria-label="Search notes"
              placeholder="Search notes..."
              value={params.get('search') || ''}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                if (event.target.value) next.set('search', event.target.value);
                else next.delete('search');
                setParams(next);
              }}
            />
          </label>
          <div className="top-actions">
            <button
              className="icon-button"
              title="Theme"
              onClick={() => {
                const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
                document.documentElement.dataset.theme = theme;
                void api('/settings', { method: 'PATCH', body: JSON.stringify({ theme }) });
              }}
            >
              <FiMoon />
            </button>
            <button className="avatar" title={user?.name}>
              {user?.name.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
