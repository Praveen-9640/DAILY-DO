import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  BookMarked,
  CheckSquare,
  CalendarClock,
  Flame,
  Smile,
  Camera,
  Target,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Palette,
  Sparkles,
  LogOut,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUniverse } from '../context/UniverseContext';
import { THEMES } from '../data/catalog';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/diaries', label: 'My Diaries', icon: BookMarked },
  { to: '/today', label: "Today's Planner", icon: CheckSquare },
  { to: '/tomorrow', label: "Tomorrow's Plan", icon: CalendarClock },
  { to: '/habits', label: 'Daily Habits', icon: Flame },
  { to: '/mood', label: 'Mood Tracker', icon: Smile },
  { to: '/memories', label: 'Memories', icon: Camera },
  { to: '/goals', label: 'Goals & Dreams', icon: Target },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout({ children }) {
  const { user, signOut } = useAuth();
  const { state, setTheme, todayStats, syncStatus, pendingSyncCount, syncNow, flushBeforeSignOut } = useUniverse();

  const handleSignOut = async () => {
    try {
      await flushBeforeSignOut();
    } catch {
      // pending ops remain safely in per-user localStorage queue
    }
    await signOut();
  };
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const location = useLocation();

  const currentTheme = THEMES.find((t) => t.id === state.theme) || THEMES[0];

  const SidebarContent = ({ isMobile = false }) => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '14px 10px' }}>
      {/* Brand Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isMobile ? 'center' : 'space-between',
          padding: '2px 6px 14px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: 10,
        }}
      >
        {(!collapsed || isMobile) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--accent-glow)',
              }}
            >
              <Sparkles size={16} color="#fff" />
            </div>
            <div>
              <div className="font-display" style={{ fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.1 }}>
                DAILYDO
              </div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Personal Universe</div>
            </div>
          </div>
        )}

        {isMobile ? (
          <button type="button" className="btn-ghost" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        ) : (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ padding: 5 }}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, overflowY: 'auto' }}>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const isActive = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? label : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: collapsed && !isMobile ? '9px' : '8px 10px',
                justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
                borderRadius: 10,
                fontSize: '0.86rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-gradient)' : 'transparent',
                boxShadow: isActive ? 'var(--accent-glow)' : 'none',
                transition: 'all 0.2s ease',
              }}
            >
              <Icon size={16} style={{ flexShrink: 0 }} />
              {(!collapsed || isMobile) && <span>{label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Mini Progress + Account Sign Out */}
      {(!collapsed || isMobile) ? (
        <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Today&apos;s Progress</span>
              <span style={{ color: 'var(--accent-secondary)', fontWeight: 700 }}>{todayStats.percentage}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--border-subtle)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${todayStats.percentage}%`,
                  background: 'var(--accent-gradient)',
                  borderRadius: 999,
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
          </div>

          {user && (
            <div
              style={{
                padding: '9px 10px',
                borderRadius: 12,
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span
                title={user.email}
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  flex: 1,
                }}
              >
                {user.email}
              </span>
              <button
                type="button"
                className="btn-ghost"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                style={{ padding: '4px 6px', color: 'var(--danger)', flexShrink: 0 }}
              >
                <LogOut size={14} />
              </button>
            </div>
          )}
        </div>
      ) : (
        user && (
          <button
            type="button"
            className="btn-ghost"
            onClick={handleSignOut}
            title={`Sign out (${user.email})`}
            aria-label="Sign out"
            style={{ marginTop: 12, padding: 10, justifyContent: 'center', color: 'var(--danger)' }}
          >
            <LogOut size={17} />
          </button>
        )
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', position: 'relative', zIndex: 1 }}>
      {/* Desktop Sidebar */}
      <aside
        className="desktop-sidebar"
        style={{
          width: collapsed ? 64 : 212,
          flexShrink: 0,
          background: 'var(--bg-surface)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRight: '1px solid var(--border-subtle)',
          transition: 'width 0.25s ease',
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 900,
            }}
          >
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 260,
                height: '100%',
                background: 'var(--bg-surface-solid)',
                borderRight: '1px solid var(--border-subtle)',
              }}
            >
              <SidebarContent isMobile />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Bar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            backdropFilter: 'blur(14px)',
            position: 'sticky',
            top: 0,
            zIndex: 50,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn btn-ghost"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
              ✨ {state.userName}&apos;s Universe
            </span>
          </div>

          {/* Cloud Sync Status + Quick Theme Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={syncNow}
              title="Click to sync now"
              className="btn-ghost"
              style={{
                padding: '6px 10px',
                fontSize: '0.78rem',
                borderRadius: 999,
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color:
                  syncStatus === 'error'
                    ? 'var(--danger)'
                    : syncStatus === 'offline'
                    ? 'var(--warning)'
                    : syncStatus === 'syncing'
                    ? 'var(--accent-secondary)'
                    : 'var(--success)',
              }}
            >
              {syncStatus === 'offline' ? (
                <CloudOff size={14} />
              ) : syncStatus === 'syncing' ? (
                <RefreshCw size={14} />
              ) : (
                <Cloud size={14} />
              )}
              <span>
                {syncStatus === 'synced'
                  ? 'Cloud Synced'
                  : syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'offline'
                  ? pendingSyncCount > 0
                    ? `Offline (${pendingSyncCount})`
                    : 'Offline'
                  : `Retry Sync (${pendingSyncCount})`}
              </span>
            </button>

            <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setThemeMenuOpen((o) => !o)}
              style={{ padding: '5px 11px', fontSize: '0.78rem' }}
            >
              <Palette size={14} color="var(--accent-primary)" />
              <span>{currentTheme.name}</span>
            </button>

            <AnimatePresence>
              {themeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  className="glass-card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 8px)',
                    width: 210,
                    padding: 8,
                    zIndex: 200,
                    background: 'var(--bg-surface-solid)',
                  }}
                >
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        setThemeMenuOpen(false);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 10,
                        fontSize: '0.84rem',
                        fontWeight: state.theme === t.id ? 600 : 500,
                        background: state.theme === t.id ? 'var(--accent-soft)' : 'transparent',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${t.previewColors[0]}, ${t.previewColors[1]})`,
                          border: '1px solid var(--border-strong)',
                          flexShrink: 0,
                        }}
                      />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </div>
        </header>

        <main style={{ flex: 1, padding: '16px 20px', maxWidth: 1380, width: '100%', margin: '0 auto' }}>
          {children}
        </main>
      </div>

      {/* Responsive CSS for Sidebar/Mobile Button */}
      <style>{`
        .mobile-menu-btn { display: none; }
        @media (max-width: 860px) {
          .desktop-sidebar { display: none !important; }
          .mobile-menu-btn { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
}
